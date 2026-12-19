# Training Coach

一个面向 iPhone Safari 的独立训练平台第一版。

## 当前版本
- 响应式 iPhone / 桌面界面
- 今日训练建议
- 恢复度、HRV、睡眠、7日训练负荷
- 周训练计划
- Garmin / Intervals.icu 数据源入口预留
- 训练计划执行评估
- 演示数据模式
- GitHub Pages 自动部署工作流

## 数据连接说明
Garmin 与 Intervals.icu 的真实 OAuth / API 密钥不能放进前端静态网页。后续接入时应增加安全的服务端 API 层，并通过环境变量保存密钥。

## 本地预览
直接打开 index.html 即可预览静态版本。

## 发布
仓库包含 GitHub Actions 工作流，会在 main 分支更新后部署静态站点到 GitHub Pages（前提是仓库设置中启用了 Pages / Actions 部署）。


<!-- deployment trigger: 2026-12-19 Pages republish after unpublish -->
