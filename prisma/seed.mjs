/**
 * 示例种子数据（纯 Node，无 tsx/esbuild 依赖）
 * 运行：npm run db:seed
 * 账号密码统一为：demo1234
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "demo1234";

function days(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

const users = [
  {
    username: "linxia",
    displayName: "林夏",
    profile: {
      headline: "全栈工程师 · 开源爱好者",
      bio: "三年 Next.js / TypeScript 经验，喜欢做小而美的工具产品，目前在做一个本地优先的笔记应用。",
      city: "杭州",
      timezone: "Asia/Shanghai UTC+8",
      skills: "Next.js,TypeScript,PostgreSQL,Tailwind",
      tags: "前端,开源,远程友好",
      availability: "每周 10 小时",
      contacts: "GitHub: linxia-dev；微信：linxia_io",
      cardTheme: "indigo",
    },
  },
  {
    username: "zhouyu",
    displayName: "周屿",
    profile: {
      headline: "独立游戏美术 · 像素画 / UI",
      bio: "给独立游戏团队做过 6 款像素风 UI，喜欢赛博朋克与暖色像素的结合。",
      city: "成都",
      timezone: "Asia/Shanghai UTC+8",
      skills: "Aseprite,像素画,UI设计,角色概念",
      tags: "美术,像素风,独立游戏",
      availability: "项目制，可接周末",
      contacts: "ArtStation: zhouyu.art；邮箱：zhouyu@example.com",
      cardTheme: "violet",
    },
  },
  {
    username: "chenmo",
    displayName: "陈默",
    profile: {
      headline: "产品经理 · 从 0 到 1 做过 3 个 SaaS",
      bio: "擅长用户访谈与需求拆解，正在寻找技术合伙人一起做面向中小团队的效率工具。",
      city: "深圳",
      timezone: "Asia/Shanghai UTC+8",
      skills: "用户研究,需求分析,Figma,数据分析",
      tags: "产品,SaaS,找合伙人",
      availability: "每周 15 小时",
      contacts: "即刻：@chenmo_pm",
      cardTheme: "teal",
    },
  },
  {
    username: "suqi",
    displayName: "苏琪",
    profile: {
      headline: "数据分析 / BI 可视化",
      bio: "在电商团队做数据运营，熟悉 SQL 与看板搭建，喜欢把复杂数据讲成故事。",
      city: "上海",
      timezone: "Asia/Shanghai UTC+8",
      skills: "SQL,Python,BI,可视化",
      tags: "数据,电商,远程",
      availability: "工作日晚上",
      contacts: "邮箱：suqi@example.com",
      cardTheme: "amber",
    },
  },
  {
    username: "anran",
    displayName: "安然",
    profile: {
      headline: "内容创作者 · 小红书 3 万粉",
      bio: "写工具类测评与效率教程，擅长把新产品包装成用户听得懂的故事。",
      city: "北京",
      timezone: "Asia/Shanghai UTC+8",
      skills: "文案,短视频剪辑,增长",
      tags: "内容,增长,品牌",
      availability: "长期合作",
      contacts: "小红书：@安然的工作台",
      cardTheme: "rose",
    },
  },
];

const posts = [
  {
    author: "linxia",
    title: "招募前端搭子：一起做本地优先的笔记工具",
    category: "技术开发",
    summary: "已有可用原型，需要一位熟悉 React 的伙伴共同完善编辑器与同步模块。",
    content:
      "## 我们在做什么\n\n一个数据存在本地的 Markdown 笔记应用，目标是离线可用、同步可选。\n\n## 需要你\n\n- 熟悉 React / TypeScript\n- 对编辑器（ProseMirror / Tiptap）有兴趣\n- 每周能投入 8 小时左右\n\n## 合作方式\n\n先做 4 周冲刺，做出可演示的 MVP，再决定是否长期合作，收益按贡献分配。",
    tags: "前端,TypeScript,远程",
    location: "远程",
    mode: "线上",
    slots: 1,
    deadline: days(14),
    applicants: [{ user: "suqi", accepted: false }],
  },
  {
    author: "zhouyu",
    title: "像素风独立游戏招募 UI / 美术",
    category: "设计创意",
    summary: "一个回合制地牢探索游戏，已完成核心玩法，缺一位美术把界面统一起来。",
    content:
      "## 项目\n\n「雾城」是一款回合制地牢探索游戏，Steam 页面开发中。\n\n## 招募\n\n- UI 美术 1 名：主菜单、背包、对话框\n- 像素角色概念 1 名\n\n请附上作品集链接，报酬可谈，优先项目分成。",
    tags: "像素画,UI,独立游戏",
    location: "成都（可远程）",
    mode: "混合",
    slots: 2,
    deadline: days(21),
    applicants: [{ user: "anran", accepted: true }],
  },
  {
    author: "chenmo",
    title: "寻找技术合伙人：做面向小团队的效率工具",
    category: "创业合伙",
    summary: "已访谈 20 家 10 人左右的小团队，验证了「项目看板 + 自动周报」需求。",
    content:
      "## 背景\n\n我做了 8 年产品，最近访谈了 20 家小团队，普遍痛点是周报靠手工整理。\n\n## 找什么样的人\n\n- 能独立完成前后端的全栈工程师\n- 愿意接受前 6 个月对赌式分成\n\n## 约定\n\n每周一次线上同步，开发进度透明公开。",
    tags: "合伙人,全栈,SaaS",
    location: "深圳",
    mode: "线下",
    slots: 1,
    deadline: days(30),
    applicants: [],
  },
  {
    author: "suqi",
    title: "电商数据看板项目招募 BI 伙伴",
    category: "技术开发",
    summary: "为一家服饰品牌搭建经营看板，需要伙伴一起完成取数层与可视化。",
    content:
      "## 任务\n\n- 梳理 6 张业务表的指标口径\n- 搭建 Metabase / Superset 看板\n\n## 要求\n\n熟悉 SQL，有电商或零售数据经验。项目周期约 3 周，按里程碑结算。",
    tags: "数据,SQL,BI",
    location: "远程",
    mode: "线上",
    slots: 2,
    deadline: days(10),
    applicants: [{ user: "linxia", accepted: true }],
  },
  {
    author: "anran",
    title: "线下读书会招募主讲人（本月主题：工具与方法论）",
    category: "社群活动",
    summary: "每月一次的小型读书会，欢迎分享你最近在读的效率或方法论书籍。",
    content:
      "## 活动信息\n\n- 时间：本月最后一个周六 14:00\n- 地点：北京朝阳区某共享空间\n- 人数：20 人左右\n\n## 招募\n\n- 主讲人 2 名，每人 30 分钟分享\n- 志愿者 2 名，负责签到和拍摄",
    tags: "读书会,线下,分享",
    location: "北京朝阳",
    mode: "线下",
    slots: 4,
    deadline: days(7),
    applicants: [
      { user: "chenmo", accepted: false },
      { user: "zhouyu", accepted: false },
    ],
  },
  {
    author: "linxia",
    title: "招募开源项目文档志愿者（中文翻译）",
    category: "线上协作",
    summary: "一个 2k star 的前端开源库，需要把英文文档翻译成中文并校对。",
    content:
      "## 内容\n\n- 4 篇入门教程 + 20 个 API 说明\n- 有术语表，翻译前提供 30 分钟讲解\n\n## 要求\n\n中文表达流畅，熟悉 Markdown 与 GitHub PR 流程即可。完成翻译会署名在贡献者名单中。",
    tags: "开源,翻译,文档",
    location: "远程",
    mode: "线上",
    slots: 3,
    deadline: days(20),
    applicants: [
      { user: "suqi", accepted: false },
      { user: "zhouyu", accepted: false },
    ],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const ids = {};
  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        username: u.username,
        passwordHash,
        displayName: u.displayName,
        profile: { create: u.profile },
      },
    });
    ids[u.username] = user.id;
  }

  for (const p of posts) {
    const exists = await prisma.posting.findFirst({ where: { title: p.title } });
    if (exists) continue;
    const posting = await prisma.posting.create({
      data: {
        authorId: ids[p.author],
        title: p.title,
        category: p.category,
        summary: p.summary,
        content: p.content,
        tags: p.tags,
        location: p.location,
        mode: p.mode,
        slots: p.slots,
        deadline: p.deadline,
      },
    });
    for (const a of p.applicants) {
      await prisma.application.create({
        data: {
          postingId: posting.id,
          applicantId: ids[a.user],
          message: a.accepted
            ? "你好！我对这个项目很感兴趣，之前有相关经验，可以加个联系方式细聊。"
            : "看到招募很心动，附上我的身份卡，期待一起合作。",
          status: a.accepted ? "ACCEPTED" : "PENDING",
        },
      });
    }
  }

  console.log("✅ 种子数据已写入，演示账号密码统一为:", DEMO_PASSWORD);
  console.log("账号:", users.map((u) => u.username).join(", "));
}

main()
  .catch((e) => {
    console.error("种子数据写入失败:", e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
