CREATE TABLE IF NOT EXISTS user_info (
  user_id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  phone_no TEXT,
  nationality TEXT,
  profile_pic TEXT,
  github_acc TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'team', 'enterprise')),
  daily_generations INTEGER NOT NULL DEFAULT 0 CHECK (daily_generations >= 0),
  last_reset TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT,
  ip_address TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS teams (
  team_id TEXT PRIMARY KEY,
  team_name TEXT NOT NULL,
  team_owner_id TEXT NOT NULL,
  team_policy TEXT NOT NULL DEFAULT 'private' CHECK (team_policy IN ('private', 'invite_only', 'open')),
  description TEXT,
  avatar_url TEXT,
  creation_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (team_owner_id) REFERENCES user_info(user_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS team_members (
  team_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (team_id, user_id),
  FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users_spaces (
  space_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  space_name TEXT NOT NULL,
  space_desc TEXT,
  language TEXT NOT NULL DEFAULT 'html-css-js',
  slug TEXT UNIQUE COLLATE NOCASE,
  deployment_url TEXT,
  custom_domain TEXT UNIQUE COLLATE NOCASE,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK (is_private IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'building', 'deployed', 'archived')),
  creation_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS space_teams (
  space_id TEXT NOT NULL,
  team_id TEXT NOT NULL,
  access_level TEXT NOT NULL DEFAULT 'write' CHECK (access_level IN ('read', 'write', 'admin')),
  connected_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (space_id, team_id),
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS space_env_vars (
  env_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  var_name TEXT NOT NULL,
  var_value TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'development' CHECK (scope IN ('development', 'preview', 'production', 'all')),
  is_secret INTEGER NOT NULL DEFAULT 1 CHECK (is_secret IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (space_id, var_name, scope),
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS team_conversations (
  message_id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL,
  team_member TEXT NOT NULL,
  message TEXT,
  media_url TEXT,
  media_type TEXT,
  reply_to_id TEXT,
  is_edited INTEGER NOT NULL DEFAULT 0 CHECK (is_edited IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  FOREIGN KEY (team_member) REFERENCES user_info(user_id) ON DELETE CASCADE,
  FOREIGN KEY (reply_to_id) REFERENCES team_conversations(message_id) ON DELETE SET NULL,
  CHECK (message IS NOT NULL OR media_url IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('free', 'pro', 'team', 'enterprise')),
  price REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly', 'lifetime')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'expired')),
  payment_provider TEXT,
  provider_ref TEXT UNIQUE,
  auto_renew INTEGER NOT NULL DEFAULT 1 CHECK (auto_renew IN (0, 1)),
  purchase_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expiration_date TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hosted (
  hosted_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  space_id TEXT NOT NULL,
  requested_dn TEXT NOT NULL,
  domain_name TEXT UNIQUE COLLATE NOCASE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'provisioning', 'active', 'suspended', 'expired', 'failed')),
  ssl_status TEXT NOT NULL DEFAULT 'pending' CHECK (ssl_status IN ('pending', 'active', 'failed')),
  provider TEXT,
  deployment_url TEXT,
  price_paid REAL NOT NULL DEFAULT 0 CHECK (price_paid >= 0),
  renewal_price REAL NOT NULL DEFAULT 0 CHECK (renewal_price >= 0),
  monthly_fee REAL NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  renewal_date TEXT,
  next_maintenance TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS deployments (
  deployment_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  user_id TEXT,
  platform TEXT NOT NULL DEFAULT 'vercel' CHECK (platform IN ('vercel', 'render', 'gear', 'custom')),
  url TEXT NOT NULL,
  inspect_url TEXT,
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('queued', 'building', 'ready', 'error', 'canceled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS codebase (
  node_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  parent_folder_id TEXT,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  node_type TEXT NOT NULL CHECK (node_type IN ('file', 'folder')),
  mime_type TEXT,
  code TEXT,
  size_bytes INTEGER NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (space_id, path),
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE,
  FOREIGN KEY (parent_folder_id) REFERENCES codebase(node_id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES user_info(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS codebase_versions (
  version_id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  space_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  code TEXT NOT NULL,
  edited_by TEXT,
  commit_msg TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (node_id, version),
  FOREIGN KEY (node_id) REFERENCES codebase(node_id) ON DELETE CASCADE,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE,
  FOREIGN KEY (edited_by) REFERENCES user_info(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS space_messages (
  message_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  user_id TEXT,
  request TEXT NOT NULL,
  response TEXT,
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  usage_tokens INTEGER NOT NULL DEFAULT 0 CHECK (usage_tokens >= 0),
  response_time_ms INTEGER CHECK (response_time_ms >= 0),
  model_used TEXT,
  provider TEXT,
  status TEXT NOT NULL DEFAULT 'done' CHECK (status IN ('loading', 'generating', 'done', 'error')),
  error_message TEXT,
  message_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS usage_logs (
  log_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  space_id TEXT,
  model TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'openrouter',
  key_slot TEXT,
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  total_tokens INTEGER NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS reports (
  report_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  space_id TEXT,
  category TEXT NOT NULL DEFAULT 'bug' CHECK (category IN ('bug', 'abuse', 'billing', 'feature', 'other')),
  subject TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  review_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  space_id TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  comment TEXT,
  user_timeline TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_info(user_id) ON DELETE CASCADE,
  FOREIGN KEY (space_id) REFERENCES users_spaces(space_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_teams_owner ON teams(team_owner_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_users_spaces_user ON users_spaces(user_id);
CREATE INDEX IF NOT EXISTS idx_users_spaces_status ON users_spaces(status);
CREATE INDEX IF NOT EXISTS idx_space_teams_team ON space_teams(team_id);
CREATE INDEX IF NOT EXISTS idx_space_env_vars_space ON space_env_vars(space_id);
CREATE INDEX IF NOT EXISTS idx_team_conv_team_time ON team_conversations(team_id, created_at);
CREATE INDEX IF NOT EXISTS idx_team_conv_member ON team_conversations(team_member);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_hosted_user ON hosted(user_id);
CREATE INDEX IF NOT EXISTS idx_hosted_space ON hosted(space_id);
CREATE INDEX IF NOT EXISTS idx_hosted_status ON hosted(status);
CREATE INDEX IF NOT EXISTS idx_deployments_space_time ON deployments(space_id, created_at);
CREATE INDEX IF NOT EXISTS idx_codebase_space_parent ON codebase(space_id, parent_folder_id);
CREATE INDEX IF NOT EXISTS idx_codebase_versions_node ON codebase_versions(node_id, version);
CREATE INDEX IF NOT EXISTS idx_space_msgs_space_time ON space_messages(space_id, message_time);
CREATE INDEX IF NOT EXISTS idx_space_msgs_user ON space_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_user_time ON usage_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_usage_logs_space ON usage_logs(space_id);
CREATE INDEX IF NOT EXISTS idx_reports_user_status ON reports(user_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_space ON reviews(space_id);
