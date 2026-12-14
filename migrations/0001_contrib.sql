-- 《谷地档案》玩家共建补丁与激励积分表 (兼容 Cloudflare D1 & Bun SQLite)
CREATE TABLE IF NOT EXISTS contrib_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'item_field', -- 'item_field' | 'hybrid_combo' | 'starsea_prod' | 'starsea_creature'
  category TEXT NOT NULL,                  -- 'plants'..'habitats' | 'starsea'
  target_key TEXT NOT NULL,                -- 物品名称 或 星屿编号(如 '104')
  target_title TEXT NOT NULL,              -- 展示标题(如 '金黄突额隆头鱼' 或 '#104 暖风岛')
  field_name TEXT NOT NULL,                -- 字段名(如 '售价', '获得途径', '喜爱', '杂交组合', '特产')
  old_value TEXT NOT NULL DEFAULT '',
  new_value TEXT NOT NULL,
  is_missing_fill INTEGER NOT NULL DEFAULT 0, -- 1=填补空白缺项(+20星辉), 0=常规勘误(+10星辉)
  nickname TEXT NOT NULL DEFAULT '匿名旅人',
  note TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' | 'approved' | 'rejected' | 'archived'
  points INTEGER NOT NULL DEFAULT 10,
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_contrib_status ON contrib_submissions(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contrib_target ON contrib_submissions(category, target_key, status);
CREATE INDEX IF NOT EXISTS idx_contrib_rate ON contrib_submissions(ip_hash, created_at);
