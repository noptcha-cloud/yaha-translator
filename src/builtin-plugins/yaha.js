// yaha.ai 批量翻译：请求体对齐「自定义接口·聚合翻译」规范。
// 不带 Authorization——密钥由后台请求层按域名注入（见 libs/yaha.js 的 fetchYaha），
// 这样内容脚本和设置页都拿不到密钥本身。
const genYaha = ({ texts, fromLang, toLang, url }) => ({
  url,
  body: { texts, from: fromLang, to: toLang },
  headers: { "Content-type": "application/json" },
});

export { genYaha };
