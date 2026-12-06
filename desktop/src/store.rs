//! Read-only access to the Recall database. All writes go through the CLI.
use crate::core::recall_home;
use rusqlite::{params_from_iter, Connection, OpenFlags};
use serde::Serialize;
use std::collections::HashSet;

fn open() -> Option<Connection> {
    let f = recall_home().join("recall.db");
    if !f.is_file() {
        return None;
    }
    let c = Connection::open_with_flags(&f, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX).ok()?;
    c.busy_timeout(std::time::Duration::from_secs(2)).ok()?;
    Some(c)
}

#[derive(Serialize)]
pub struct ProjectRow {
    project: String,
    count: i64,
    last: i64,
}

#[derive(Serialize)]
pub struct Obs {
    id: i64,
    #[serde(rename = "type")]
    kind: String,
    title: String,
    narrative: String,
    facts: serde_json::Value,
    files: serde_json::Value,
    concepts: serde_json::Value,
    created_at: i64,
}

#[derive(Serialize)]
pub struct Summary {
    request: String,
    completed: String,
    learned: String,
    next_steps: String,
}

#[derive(Serialize)]
pub struct SessionRow {
    id: String,
    project: String,
    started_at: i64,
    last_at: i64,
    summary: Option<Summary>,
    observations: Vec<Obs>,
}

pub fn projects() -> Vec<ProjectRow> {
    let Some(c) = open() else { return vec![] };
    let Ok(mut st) = c.prepare(
        "SELECT project, COUNT(*), MAX(created_at) FROM observations GROUP BY project ORDER BY MAX(created_at) DESC",
    ) else {
        return vec![];
    };
    st.query_map([], |r| Ok(ProjectRow { project: r.get(0)?, count: r.get(1)?, last: r.get(2)? }))
        .map(|rows| rows.flatten().collect())
        .unwrap_or_default()
}

/// Ids of sessions that already have memory.
pub fn known_sessions() -> HashSet<String> {
    let Some(c) = open() else { return HashSet::new() };
    let ids = c
        .prepare("SELECT DISTINCT session_id FROM observations UNION SELECT DISTINCT session_id FROM summaries")
        .and_then(|mut st| st.query_map([], |r| r.get::<_, String>(0)).map(|r| r.flatten().collect()));
    ids.unwrap_or_default()
}

/// Each word quoted and OR-ed, so punctuation cannot break FTS5 syntax.
fn fts_query(q: &str) -> String {
    q.split(|c: char| !(c.is_alphanumeric() || c == '_'))
        .filter(|w| !w.is_empty())
        .map(|w| format!("\"{w}\""))
        .collect::<Vec<_>>()
        .join(" OR ")
}

fn json(s: String) -> serde_json::Value {
    serde_json::from_str(&s).unwrap_or(serde_json::Value::Array(vec![]))
}

pub fn timeline(
    project: Option<String>,
    since: Option<i64>,
    limit: Option<usize>,
    query: Option<String>,
) -> Result<Vec<SessionRow>, String> {
    let Some(c) = open() else { return Ok(vec![]) };
    let e = |x: rusqlite::Error| x.to_string();
    let matches: Option<HashSet<i64>> = match query.as_deref().map(fts_query).filter(|q| !q.is_empty()) {
        None => None,
        Some(q) => {
            let mut st = c
                .prepare("SELECT rowid FROM observations_fts WHERE observations_fts MATCH ?1 LIMIT 500")
                .map_err(e)?;
            let ids = st.query_map([q], |r| r.get::<_, i64>(0)).map_err(e)?.flatten().collect();
            Some(ids)
        }
    };
    // Sessions with observations or a summary; last activity = newest observation (or start).
    let mut sql = String::from(
        "SELECT * FROM (SELECT s.id, s.project, s.started_at,
           MAX(s.started_at, COALESCE((SELECT MAX(created_at) FROM observations WHERE session_id = s.id), 0)) AS last_at
         FROM sessions s
         WHERE (EXISTS(SELECT 1 FROM observations WHERE session_id = s.id)
             OR EXISTS(SELECT 1 FROM summaries WHERE session_id = s.id))",
    );
    let mut args: Vec<rusqlite::types::Value> = vec![];
    if let Some(p) = project {
        sql += " AND s.project = ?";
        args.push(p.into());
    }
    sql += ") WHERE 1=1";
    if let Some(t) = since {
        sql += " AND last_at >= ?";
        args.push(t.into());
    }
    sql += " ORDER BY last_at DESC";
    let mut st = c.prepare(&sql).map_err(e)?;
    let rows: Vec<(String, String, i64, i64)> = st
        .query_map(params_from_iter(args), |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))
        .map_err(e)?
        .flatten()
        .collect();
    let mut out = vec![];
    for (id, project, started_at, last_at) in rows {
        if limit.is_some_and(|l| out.len() >= l) {
            break;
        }
        let mut st = c
            .prepare(
                "SELECT id, type, title, narrative, facts, files, concepts, created_at
                 FROM observations WHERE session_id = ? ORDER BY created_at DESC",
            )
            .map_err(e)?;
        let mut observations: Vec<Obs> = st
            .query_map([&id], |r| {
                Ok(Obs {
                    id: r.get(0)?,
                    kind: r.get(1)?,
                    title: r.get(2)?,
                    narrative: r.get(3)?,
                    facts: json(r.get(4)?),
                    files: json(r.get(5)?),
                    concepts: json(r.get(6)?),
                    created_at: r.get(7)?,
                })
            })
            .map_err(e)?
            .flatten()
            .collect();
        if let Some(m) = &matches {
            observations.retain(|o| m.contains(&o.id));
            if observations.is_empty() {
                continue;
            }
        }
        let summary = c
            .query_row(
                "SELECT request, completed, learned, next_steps FROM summaries WHERE session_id = ? ORDER BY created_at DESC LIMIT 1",
                [&id],
                |r| Ok(Summary { request: r.get(0)?, completed: r.get(1)?, learned: r.get(2)?, next_steps: r.get(3)? }),
            )
            .ok();
        out.push(SessionRow { id, project, started_at, last_at, summary, observations });
    }
    Ok(out)
}
