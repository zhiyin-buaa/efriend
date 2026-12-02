-- 构建期只读自检：确认能连上数据库且业务表存在（不写任何数据）
SELECT 'users' AS table_name, count(*) AS rows FROM "User"
UNION ALL
SELECT 'postings', count(*) FROM "Posting"
UNION ALL
SELECT 'applications', count(*) FROM "Application";
