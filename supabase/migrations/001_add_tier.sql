-- 给 memberships 表添加会员等级字段
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS tier TEXT DEFAULT 'free';

-- 让现有活跃会员保持 pro 等级
UPDATE memberships SET tier = 'pro' WHERE status = 'active' AND tier = 'free';
