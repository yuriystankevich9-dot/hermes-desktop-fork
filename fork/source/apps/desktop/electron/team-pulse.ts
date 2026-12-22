import {readdirSync} from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
/* pulse17-board */
export function pulseSnapshot(home: string) {
  const dir=join(home,'kanban','boards');
  const files=[['default',join(home,'kanban.db')]];
  if (existsSync(dir)) {
    for (const entry of readdirSync(dir,{withFileTypes:true})) {
      if (entry.isDirectory() && entry.name!=='default') files.push([entry.name,join(dir,entry.name,'kanban.db')]);
    }
  }
  const rows=[];
  for (const [board,file] of files) {
    if (!existsSync(file)) continue;
    try {
      const db=new DatabaseSync(file,{readOnly:true,allowExtension:false});
      try {
        rows.push(...db.prepare(`SELECT ? AS board, t.id, r.id AS run_id, t.status,
          NULLIF(t.model_override,'') AS model, substr(t.title,1,160) AS detail, r.started_at*1000 AS start,
          CASE WHEN json_valid(r.metadata) THEN json_extract(r.metadata,'$.worker_session_id') END AS worker_session_id,
          (SELECT CASE WHEN json_valid(e.payload) THEN json_extract(e.payload,'$.creator_task_id') END
           FROM task_events e WHERE e.task_id=t.id AND e.kind='created' ORDER BY e.id LIMIT 1) AS creator_task_id
          FROM tasks t JOIN task_runs r ON r.id=t.current_run_id AND r.task_id=t.id
          WHERE t.status='running' AND r.ended_at IS NULL
          AND (r.claim_expires > unixepoch() OR r.last_heartbeat_at >= unixepoch()-3600)
          ORDER BY r.started_at LIMIT 100`).all(board));
      } finally { db.close(); }
    } catch { rows.push({boardUnavailable:true}); }
  }
  return rows;
}
/* end pulse17-board */
