#!/usr/bin/env node
// 快速创建新文章的脚本
// 使用: npm run new "文章标题"

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 解析标题参数
const title = process.argv.slice(2).join(' ').trim();

if (!title) {
  console.error('❌ 请提供文章标题: npm run new "文章标题"');
  process.exit(1);
}

// 简单的 slug 生成（去空格、去特殊字符）
const slug = title
  .toLowerCase()
  .replace(/[\s]+/g, '-')
  .replace(/[^\w\u4e00-\u9fa5-]/g, '')
  .slice(0, 60);

const date = new Date();
const dateStr = date.toISOString().slice(0, 10);
const timeStr = date.toISOString().slice(0, 19).replace('T', ' ');

const contentDir = path.resolve(__dirname, '../src/content/posts');

// 确保目录存在
if (!fs.existsSync(contentDir)) {
  fs.mkdirSync(contentDir, { recursive: true });
}

const frontmatter = `---
title: "${title.replace(/"/g, '\\"')}"
description: "在这里写一个简短的描述"
publishDate: ${dateStr}
tags: []
---

在这里开始写你的文章...

## 二级标题

### 三级标题

- 列表项 1
- 列表项 2

\`\`\`js
// 代码示例
const hello = 'world';
console.log(hello);
\`\`\`

> 引用块

---

> 本文由 \`npm run new\` 于 ${timeStr} 创建
`;

const filePath = path.join(contentDir, `${slug}.md`);

if (fs.existsSync(filePath)) {
  console.error(`❌ 文件已存在: ${slug}.md`);
  process.exit(1);
}

fs.writeFileSync(filePath, frontmatter, 'utf-8');

console.log(`✅ 文章已创建: src/content/posts/${slug}.md`);
console.log(`📝 请打开文件开始写作`);
console.log(`🚀 写好后 git push 即可自动部署`);
