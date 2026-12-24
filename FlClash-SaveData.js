// Clash / FlClash 极简统一扩展脚本（SSOT 自动生成 · 平台=android）
// 1. 检测到混合配置（带 proxy-providers）：直接透传并保底 ipv6: false
// 2. 作用于付费备用订阅（如轻语机场）：输出与混合模式 100% 同口径的 4 入口 hidden:true 精简架构

function main(config, profileName) {
  if (!config || typeof config !== "object") {
    return config;
  }

  if (
    (config["proxy-providers"] &&
      typeof config["proxy-providers"] === "object" &&
      Object.keys(config["proxy-providers"]).length > 0) ||
    /混合省流|hybrid/i.test(String(profileName || ""))
  ) {
    config["ipv6"] = false;
    return config;
  }

  const TRANSPARENT_DIRECT_DOMAINS = [
    "just.edu.cn",
    "edu.cn",
    "17wanxiao.com",
    "wanxiao.com",
    "newcapec.cn",
    "newcapec.com.cn",
    "capec.com.cn",
    "zanao.com",
    "cnki.net",
    "wanfangdata.com.cn",
    "chaoxing.com",
    "cqvip.com",
    "chsi.com.cn",
    "xueyinonline.com",
    "gov.cn",
    "12306.cn",
    "longyixing.cn",
    "10086.cn",
    "icbc.com.cn",
    "ccb.com",
    "abchina.com",
    "boc.cn",
    "bankcomm.com",
    "cmbchina.com",
    "psbc.com",
    "unionpay.com",
    "cup.com.cn",
    "95516.com",
    "alipay.com",
    "alipay.net",
    "alipaydns.com",
    "alipayobjects.com",
    "antgroup.com",
    "tenpay.com",
    "wechatpay.cn",
    "pay.weixin.qq.com",
    "ebscn.com",
    "chinastock.com.cn",
    "citics.com",
    "ecitic.com",
    "eastmoney.com",
    "1234567.com.cn",
    "10jqka.com.cn",
    "cls.cn",
    "wallstreetcn.com"
];
  const DOMESTIC_APP_DIRECT_DOMAINS = [
    "deepseek.com",
    "fanqietodo.com",
    "maimemo.com",
    "eudic.net",
    "frdic.com",
    "fenbi.com",
    "zsxq.com",
    "jihuanshe.com",
    "iflyrec.com",
    "codefather.cn"
];
  const GOOGLE_PAYMENT_DOMAINS = [
    "wallet.google.com",
    "pay.google.com",
    "payments.google.com",
    "wallet-pa.googleapis.com",
    "payments-pa.googleapis.com"
];
  const CRYPTO_EXCHANGE_DOMAINS = [
    "binance.com",
    "binance.me",
    "binance.cloud",
    "binance.info",
    "bnbstatic.com",
    "binancezh.top",
    "bybit.com",
    "bytick.com",
    "bycsi.com",
    "byabcde.com",
    "bybit-global.com"
];
  const OVERSEAS_SOCIAL_DOMAINS = [
    "x.com",
    "twitter.com",
    "twimg.com",
    "t.co",
    "instagram.com",
    "cdninstagram.com",
    "fbcdn.net",
    "investing.com",
    "invdn.com"
];
  const SPOTIFY_EXTRA_DOMAINS = [
    "audio-ak-spotify-com.akamaized.net",
    "heads4-ak-spotify-com.akamaized.net",
    "audio4-ak-spotify-com.akamaized.net",
    "audio-akp-spotify-com.akamaized.net",
    "spotifycdn.com",
    "scdn.co"
];
  const DIRECT_CIDRS = [
    "10.0.0.0/8",
    "172.16.0.0/12",
    "192.168.0.0/16",
    "121.40.11.192/32"
];
  const BASE_FAKE_IP_FILTER = [
    "*.lan",
    "*.local",
    "*.arpa",
    "*.ts.net",
    "+.tailscale.com",
    "+.tailscale.io",
    "time.*.com",
    "ntp.*.com",
    "+.stun.*.*",
    "+.stun.*.*.*",
    "+.stun.*.*.*.*",
    "+.push.apple.com",
    "+.market.xiaomi.com",
    "localhost.ptlogin2.qq.com",
    "*.msftncsi.com",
    "www.msftconnecttest.com",
    "geosite:private"
];
  const DIRECT_PROCESSES = [];
  const AI_RULES = [
    "GEOSITE,openai,🤖 AI 专用",
    "DOMAIN-SUFFIX,openai.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,chatgpt.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,oaistatic.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,oaiusercontent.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,sora.com,🤖 AI 专用",
    "GEOSITE,anthropic,🤖 AI 专用",
    "DOMAIN-SUFFIX,anthropic.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,claude.ai,🤖 AI 专用",
    "DOMAIN-SUFFIX,claude.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,claudeusercontent.com,🤖 AI 专用",
    "GEOSITE,google-gemini,🤖 AI 专用",
    "DOMAIN-SUFFIX,gemini.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,aistudio.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,makersuite.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,ai.google.dev,🤖 AI 专用",
    "DOMAIN-SUFFIX,notebooklm.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,notebooklm.google,🤖 AI 专用",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,robinfrontend-pa.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,assistant-s3-pa.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,proactivebackend-pa.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,geller-pa.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,aisandbox-pa.googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,alkalimakersuite-pa.clients6.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,bard.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,deepmind.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,deepmind.google,🤖 AI 专用",
    "DOMAIN-SUFFIX,jules.google.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,labs.google,🤖 AI 专用",
    "DOMAIN-SUFFIX,antigravity.google,🤖 AI 专用",
    "DOMAIN-SUFFIX,googleapis.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,perplexity.ai,🤖 AI 专用",
    "DOMAIN-SUFFIX,x.ai,🤖 AI 专用",
    "DOMAIN-SUFFIX,grok.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,cursor.sh,🤖 AI 专用",
    "DOMAIN-SUFFIX,cursor.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,cursor-cdn.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,githubcopilot.com,🤖 AI 专用",
    "DOMAIN-SUFFIX,copilot.github.com,🤖 AI 专用"
];

  const transparentPlus = TRANSPARENT_DIRECT_DOMAINS.map((d) => `+.${d}`);
  const transparentDnsPolicy = Object.fromEntries(
    transparentPlus.map((pattern) => [
      pattern,
      ["system", "https://doh.pub/dns-query", "119.29.29.29"],
    ])
  );

  // 1. 底层性能与防断流
  config["log-level"] = "warning";
  config["ipv6"] = false;
  config["tcp-concurrent"] = false;
  config["unified-delay"] = true;
  config["keep-alive-idle"] = 15;
  config["keep-alive-interval"] = 15;
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 168;
  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  // 2. Sniffer 域名嗅探（跳过透明直连域名）
  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": true,
    sniff: {
      HTTP: { ports: [80, "8080-8880"], "override-destination": true },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] },
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com", ...transparentPlus],
  };

  // 3. DNS 与 Fake-IP 排除（含 Tailscale 域名与全量透明直连）
  config.dns = {
    enable: true,
    listen: ":53",
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": [...BASE_FAKE_IP_FILTER, ...transparentPlus, "geosite:cn"],
    "use-hosts": true,
    "use-system-hosts": true,
    "respect-rules": true,
    "default-nameserver": ["119.29.29.29", "223.5.5.5"],
    "proxy-server-nameserver": ["https://doh.pub/dns-query", "https://1.12.12.12/dns-query"],
    "direct-nameserver": ["https://doh.pub/dns-query", "https://223.5.5.5/dns-query"],
    "nameserver-policy": {
      ...transparentDnsPolicy,
      "geosite:cn,private": ["https://223.5.5.5/dns-query", "https://doh.pub/dns-query"],
    },
    nameserver: ["https://1.1.1.1/dns-query", "https://dns.google/dns-query"],
  };

  // 4. 节点分类（安全区排除港澳中俄与说明条目）
  const rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  const infoJunkRe = /(官网|剩余|到期|套餐|流量|重置|过滤|通知|地址|节点|网址|更新)/i;
  const blockedRe = /(香港|澳门|中国|大陆|回国|俄|白俄|伊朗|朝鲜|古巴|叙利亚|乌克兰|\bHK\b|\bMO\b|\bCN\b|\bRU\b|\bBY\b|\bIR\b|\bKP\b|\bCU\b|\bSY\b|\bUA\b|hong\s*kong|macau|macao|russia)/i;
  const highMulRe = /(x[2-9]|x\d\d)/i;
  const lowHalfRe = /(x0\.5)/i;
  const sgRe = /(新加坡|SG)/i;
  const usRe = /(美国|US)/i;
  const jptwRe = /(日本|台湾|JP|TW)/i;

  const allNames = rawProxies.map((p) => p && p.name).filter((n) => n && !infoJunkRe.test(n));
  const safeAll = allNames.filter((n) => !blockedRe.test(n));
  const sgUs1x = safeAll.filter((n) => (sgRe.test(n) || usRe.test(n)) && !lowHalfRe.test(n) && !highMulRe.test(n));
  const jptw1x = safeAll.filter((n) => jptwRe.test(n) && !lowHalfRe.test(n) && !highMulRe.test(n));
  const safe05x = safeAll.filter((n) => lowHalfRe.test(n));
  const safe4x = safeAll.filter((n) => highMulRe.test(n));
  const sgAll = safeAll.filter((n) => sgRe.test(n));
  const usAll = safeAll.filter((n) => usRe.test(n));
  const jptwAll = safeAll.filter((n) => jptwRe.test(n));
  const tw1x = allNames.filter((n) => /(台湾|\bTW\b)/i.test(n) && !lowHalfRe.test(n) && !highMulRe.test(n));
  const cryptoBackup = allNames.filter(
    (n) =>
      /(台湾|韩国|澳大利亚|马来西亚|越南|泰国|\bTW\b|\bKR\b|\bAU\b|\bMY\b)/i.test(n) &&
      !/(美国|香港|澳门|新加坡|日本|英国|加拿大|中国|俄|\bUS\b|\bHK\b|\bMO\b|\bSG\b|\bJP\b|\bUK\b|\bGB\b|\bCA\b|\bCN\b|\bRU\b)/i.test(n)
  );

  const nonEmpty = (arr, fb) => (arr.length > 0 ? arr : fb);
  const fallbackPool = nonEmpty(safeAll, nonEmpty(allNames, ["DIRECT"]));

  const mkFallback = (name, proxies, interval = 300) => ({
    name,
    type: "fallback",
    hidden: true,
    url: "http://www.gstatic.com/generate_204",
    interval,
    timeout: 3000,
    "expected-status": 204,
    "max-failed-times": 2,
    lazy: true,
    proxies: nonEmpty(proxies, fallbackPool),
  });

  // 前台仅展示 4 张卡片，所有自动/回退子组 hidden: true
  config["proxy-groups"] = [
    {
      name: "🚀 日常上网",
      type: "select",
      proxies: [
        "🛡️ AI 付费自动 (1x→0.5x→4x)",
        "🛡️ AI 付费新加坡 (1x优先)",
        "🛡️ AI 付费美国 (1x优先)",
        "🛡️ AI 付费日台 (1x优先)",
        "DIRECT",
        ...allNames,
      ],
    },
    {
      name: "🤖 AI 专用",
      type: "select",
      proxies: [
        "🛡️ AI 付费自动 (1x→0.5x→4x)",
        "🛡️ AI 付费新加坡 (1x优先)",
        "🛡️ AI 付费美国 (1x优先)",
        "🛡️ AI 付费日台 (1x优先)",
        ...fallbackPool,
      ],
    },
    {
      name: "🪙 交易所专用",
      type: "select",
      proxies: [
        "🪙 交易所自动 (台湾1x→亚太)",
        "🪙 台湾 1x BGP",
        ...nonEmpty(cryptoBackup, fallbackPool),
      ],
    },
    {
      name: "🎬 流媒体",
      type: "select",
      proxies: [
        "🛡️ AI 0.5x 备用",
        "🛡️ AI 付费自动 (1x→0.5x→4x)",
        "🚀 日常上网",
      ],
    },
    {
      name: "🐟 漏网之鱼",
      type: "select",
      proxies: ["🚀 日常上网", "🛡️ AI 付费自动 (1x→0.5x→4x)", "DIRECT"],
    },
    mkFallback("🛡️ AI 付费自动 (1x→0.5x→4x)", [
      "🛡️ AI 新美 1x BGP",
      "🛡️ AI 日台 1x BGP",
      "🛡️ AI 0.5x 备用",
      "🛡️ AI 4x 兜底",
    ]),
    mkFallback("🛡️ AI 新美 1x BGP", sgUs1x),
    mkFallback("🛡️ AI 日台 1x BGP", jptw1x),
    mkFallback("🛡️ AI 0.5x 备用", safe05x),
    mkFallback("🛡️ AI 4x 兜底", safe4x, 600),
    mkFallback("🛡️ AI 付费新加坡 (1x优先)", sgAll),
    mkFallback("🛡️ AI 付费美国 (1x优先)", usAll),
    mkFallback("🛡️ AI 付费日台 (1x优先)", jptwAll),
    mkFallback("🪙 交易所自动 (台湾1x→亚太)", ["🪙 台湾 1x BGP", "🪙 交易所备用 (台4x/韩/澳/马)"]),
    mkFallback("🪙 台湾 1x BGP", tw1x),
    mkFallback("🪙 交易所备用 (台4x/韩/澳/马)", cryptoBackup, 600),
    mkFallback("🛰️ Tailscale 中继 (亚太1x)", ["🛡️ AI 日台 1x BGP", "🛡️ AI 付费新加坡 (1x优先)"]),
  ];

  // 5. 统一分流规则（与混合模式 100% 同口径）
  config.rules = [
    "DOMAIN-SUFFIX,ts.net,DIRECT",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "DOMAIN-SUFFIX,tailscale.com,🛰️ Tailscale 中继 (亚太1x)",
    "DOMAIN-SUFFIX,tailscale.io,🛰️ Tailscale 中继 (亚太1x)",
    ...DIRECT_CIDRS.map((c) => `IP-CIDR,${c},DIRECT,no-resolve`),
    ...TRANSPARENT_DIRECT_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},DIRECT`),
    ...DOMESTIC_APP_DIRECT_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},DIRECT`),
    "DOMAIN,dns.alidns.com,DIRECT",
    "DOMAIN,doh.pub,DIRECT",
    "AND,((NETWORK,UDP),(DST-PORT,19302)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,5349)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,google)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,spotify)),REJECT",
    "GEOSITE,category-ads-all,REJECT",
    ...DIRECT_PROCESSES.map((p) => `PROCESS-NAME,${p},DIRECT`),
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,apple,DIRECT",
    "GEOSITE,onedrive,DIRECT",
    "DOMAIN-KEYWORD,onedrive,DIRECT",
    "GEOSITE,steam@cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",
    "DOMAIN-SUFFIX,browserleaks.com,🚀 日常上网",
    "DOMAIN-SUFFIX,ipleak.net,🚀 日常上网",
    "DOMAIN-SUFFIX,whoer.net,🚀 日常上网",
    ...GOOGLE_PAYMENT_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},🛡️ AI 付费自动 (1x→0.5x→4x)`),
    ...AI_RULES,
    ...CRYPTO_EXCHANGE_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},🪙 交易所专用`),
    "GEOSITE,telegram,🚀 日常上网",
    "GEOIP,telegram,🚀 日常上网,no-resolve",
    "GEOSITE,twitter,🚀 日常上网",
    "GEOSITE,instagram,🚀 日常上网",
    ...OVERSEAS_SOCIAL_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},🚀 日常上网`),
    "GEOSITE,youtube,🚀 日常上网",
    "GEOSITE,google,🚀 日常上网",
    ...SPOTIFY_EXTRA_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},🎬 流媒体`),
    "GEOSITE,spotify,🎬 流媒体",
    "GEOSITE,netflix,🎬 流媒体",
    "GEOSITE,disney,🎬 流媒体",
    "GEOSITE,twitch,🎬 流媒体",
    "GEOSITE,hbo,🎬 流媒体",
    "GEOSITE,tiktok,🎬 流媒体",
    "DOMAIN-SUFFIX,vimeo.com,🎬 流媒体",
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT,no-resolve",
    "MATCH,🐟 漏网之鱼",
  ];

  return config;
}
