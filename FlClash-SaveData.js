// Clash Verge Rev 全局扩展脚本 - 自适应双模式 (2026-12-21)
// 模式 1（商业机场，如轻语机场）：新加坡/美国 低倍→4x 故障回退 + 流媒体省流 + YouTube 与 Google 同出口
// 模式 2（CF 自建 edgetunnel / vless+ws 订阅）：保留原生策略组与全量分流规则（不再误改 🎯 全球直连 / 🛑 全球拦截），
//        仅注入透明直连清单、关闭 IPv6、禁 QUIC、去 198.18 脏规则、明确 udp:false 与测速降频(lazy:true, interval:600)

function main(config, profileName) {
  if (!config || typeof config !== "object") {
    return config;
  }

  // 混用省流配置（自带 proxy-providers 双订阅）：保留其自定义分组、规则与 WebRTC 拦截，直接放行
  if (
    (config["proxy-providers"] &&
      typeof config["proxy-providers"] === "object" &&
      Object.keys(config["proxy-providers"]).length > 0) ||
    /混合省流|hybrid/i.test(String(profileName || ""))
  ) {
    config["ipv6"] = false;
    return config;
  }

  // 0. 透明直连清单（校园网 / 学术库 / 政务网银 / 镇江公交 — 做到如同未开代理）
  const TRANSPARENT_DIRECT_DOMAINS = [
    "just.edu.cn",
    "edu.cn",
    "cnki.net",
    "wanfangdata.com.cn",
    "chaoxing.com",
    "cqvip.com",
    "chsi.com.cn",
    "xueyinonline.com",
    "gov.cn",
    "12306.cn",
    "icbc.com.cn",
    "ccb.com",
    "abchina.com",
    "boc.cn",
    "bankcomm.com",
    "cmbchina.com",
    "unionpay.com",
    "95516.com",
    "longyixing.cn",
  ];
  const transparentPlus = TRANSPARENT_DIRECT_DOMAINS.map((d) => `+.${d}`);
  const transparentDnsPolicy = Object.fromEntries(
    transparentPlus.map((pattern) => [
      pattern,
      ["system", "https://doh.pub/dns-query", "119.29.29.29"],
    ])
  );
  const transparentDirectRules = [
    // Tailscale P2P 数据面与内网网段绝对置顶放行（tailscale.com DERP 信令走代理，避免被本地运营商拦截）
    "DOMAIN-SUFFIX,ts.net,DIRECT",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,121.40.11.192/32,DIRECT,no-resolve",
    ...TRANSPARENT_DIRECT_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},DIRECT`),
  ];

  // 1. 底层性能与长连接防断流优化（两种模式共用）
  config["log-level"] = "warning";
  config["ipv6"] = false;
  config["tcp-concurrent"] = false;
  config["keep-alive-idle"] = 15;
  config["keep-alive-interval"] = 15;
  config["geodata-mode"] = true;
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 168; // 每 7 天更新一次 geosite/geoip
  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  // 2. 开启 Sniffer 域名嗅探（防止 TUN 模式下浏览器 DoH 或纯 IP 请求绕过域名分流）
  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": true,
    sniff: {
      HTTP: {
        ports: [80, "8080-8880"],
        "override-destination": true,
      },
      TLS: {
        ports: [443, 8443],
      },
      QUIC: {
        ports: [443, 8443],
      },
    },
    "skip-domain": [
      "Mijia Cloud",
      ...transparentPlus,
    ],
  };

  // 3. DNS 优化（关闭 IPv6 防 Google API 断流 + DNSPod 解析代理节点）
  config.dns = {
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": [
      "*.lan",
      "*.local",
      "*.arpa",
      "*.ts.net",
      "time.*.com",
      "ntp.*.com",
      "+.stun.*.*",
      "+.stun.*.*.*",
      "+.stun.*.*.*.*",
      "+.market.xiaomi.com",
      "localhost.ptlogin2.qq.com",
      "*.msftncsi.com",
      "www.msftconnecttest.com",
      "geosite:private",
      ...transparentPlus,
      "geosite:cn",
    ],
    "use-hosts": true,
    "respect-rules": true,
    "default-nameserver": [
      "119.29.29.29",
      "223.5.5.5",
    ],
    "proxy-server-nameserver": [
      "https://doh.pub/dns-query",
      "https://1.12.12.12/dns-query",
    ],
    "direct-nameserver": [
      "https://doh.pub/dns-query",
      "https://223.5.5.5/dns-query",
    ],
    "nameserver-policy": {
      ...transparentDnsPolicy,
      "geosite:cn,private": [
        "https://223.5.5.5/dns-query",
        "https://doh.pub/dns-query",
      ],
    },
    nameserver: [
      "https://1.1.1.1/dns-query",
      "https://dns.google/dns-query",
    ],
  };

  // 共用前置规则（透明直连 / DoH 防环 / 禁 QUIC / 广告与本地大流量进程直连）
  const commonPrependRules = [
    ...transparentDirectRules,
    "DOMAIN,dns.alidns.com,DIRECT",
    "DOMAIN,doh.pub,DIRECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,google)),REJECT",
    "GEOSITE,category-ads-all,REJECT",
    "PROCESS-NAME,com.baidu.netdisk,DIRECT",
    "PROCESS-NAME,com.alicloud.databox,DIRECT",
    "PROCESS-NAME,com.quark.browser,DIRECT",
    "PROCESS-NAME,com.xunlei.downloadprovider,DIRECT",
    "PROCESS-NAME,com.microsoft.skydrive,DIRECT",
    "PROCESS-NAME,tv.danmaku.bili,DIRECT",
    "PROCESS-NAME,com.ss.android.ugc.aweme,DIRECT",
    "PROCESS-NAME,com.xingin.xhs,DIRECT",
    "PROCESS-NAME,com.smile.gifmaker,DIRECT",
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,apple,DIRECT",
    "GEOSITE,onedrive,DIRECT",
    "DOMAIN-KEYWORD,onedrive,DIRECT",
    "GEOSITE,steam@cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",
  ];

  // 清理订阅中把 Apple / OneDrive 强行指去代理的条目及 198.18 脏规则
  const shouldDropRule = (rule) =>
    /^(DOMAIN-KEYWORD,onedrive|DOMAIN,onedrive\.live\.com|DOMAIN-SUFFIX,(apps|itunes|blobstore)\.apple\.com|IP-CIDR,198\.18\.0\.0\/16),/i.test(
      rule
    );

  // 4. 自动识别订阅类型：CF 自建 edgetunnel (无地区名且全部为 vless+ws) vs 商业地区机场
  const isInfo = (n) => /官网|剩余流量|距离下次重置|到期|套餐/i.test(n);
  const proxyObjs = Array.isArray(config.proxies) ? config.proxies.filter((p) => p && p.name) : [];
  const usableProxyObjs = proxyObjs.filter((p) => !isInfo(p.name));
  const hasRegionNodes = usableProxyObjs.some((p) =>
    /新加坡|\bSG\b|美国|\bUS\b|香港|\bHK\b|日本|\bJP\b|台湾|\bTW\b/i.test(p.name)
  );
  const isCfSelfHosted =
    usableProxyObjs.length > 0 &&
    !hasRegionNodes &&
    usableProxyObjs.every(
      (p) =>
        String(p.type || "").toLowerCase() === "vless" &&
        String(p.network || "").toLowerCase() === "ws"
    );

  const testUrl = "http://www.gstatic.com/generate_204";
  const MAIN_GROUP = "🚀 节点选择";
  const AI_GROUP = "🤖 AI 专用";
  const AI_AUTO_GROUP = "🛡️ AI 自动 (新美日台)";
  const AI_SAFE_GROUP = "🛡️ AI 安全节点 (排除港/澳/中/俄)";

  // 严格禁止 AI 服务命中的受限/不支持地区（OpenAI / Claude / Gemini API 均受限或封禁）
  const isAiBlocked = (n) =>
    /香港|\bHK\b|hong\s*kong|澳门|\bMO\b|macau|macao|中国|\bCN\b|大陆|回国|俄罗斯|\bRU\b|russia|白俄|\bBY\b|伊朗|\bIR\b|朝鲜|\bKP\b|古巴|\bCU\b|叙利亚|\bSY\b|乌克兰|\bUA\b/i.test(
      n
    );

  // 全量 AI 分流规则（严禁直连或回落至香港/澳门/大陆/俄等受限地区）
  const buildAiRules = (targetGroup) => [
    `GEOSITE,openai,${targetGroup}`,
    `DOMAIN-SUFFIX,openai.com,${targetGroup}`,
    `DOMAIN-SUFFIX,chatgpt.com,${targetGroup}`,
    `DOMAIN-SUFFIX,oaistatic.com,${targetGroup}`,
    `DOMAIN-SUFFIX,oaiusercontent.com,${targetGroup}`,
    `DOMAIN-SUFFIX,sora.com,${targetGroup}`,
    `GEOSITE,anthropic,${targetGroup}`,
    `DOMAIN-SUFFIX,anthropic.com,${targetGroup}`,
    `DOMAIN-SUFFIX,claude.ai,${targetGroup}`,
    `DOMAIN-SUFFIX,claude.com,${targetGroup}`,
    `DOMAIN-SUFFIX,claudeusercontent.com,${targetGroup}`,
    `GEOSITE,google-gemini,${targetGroup}`,
    `DOMAIN-SUFFIX,gemini.google.com,${targetGroup}`,
    `DOMAIN-SUFFIX,aistudio.google.com,${targetGroup}`,
    `DOMAIN-SUFFIX,makersuite.google.com,${targetGroup}`,
    `DOMAIN-SUFFIX,ai.google.dev,${targetGroup}`,
    `DOMAIN-SUFFIX,notebooklm.google.com,${targetGroup}`,
    `DOMAIN-SUFFIX,notebooklm.google,${targetGroup}`,
    `DOMAIN-SUFFIX,generativelanguage.googleapis.com,${targetGroup}`,
    `DOMAIN-SUFFIX,jules.google.com,${targetGroup}`,
    `DOMAIN-SUFFIX,labs.google,${targetGroup}`,
    `DOMAIN-SUFFIX,antigravity.google,${targetGroup}`,
    `DOMAIN-SUFFIX,googleapis.com,${targetGroup}`,
    `DOMAIN-SUFFIX,perplexity.ai,${targetGroup}`,
    `DOMAIN-SUFFIX,x.ai,${targetGroup}`,
    `DOMAIN-SUFFIX,grok.com,${targetGroup}`,
  ];

  // === 模式 2：CF 自建 edgetunnel 订阅 ===
  if (isCfSelfHosted) {
    // 保持 servername / ws Host / skip-cert-verify: false，显式关闭 udp 适配 CF Workers WS
    config.proxies = proxyObjs.map((p) =>
      Object.assign({}, p, {
        udp: false,
        "skip-cert-verify": false,
      })
    );

    const existingGroups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
    const cfNames = usableProxyObjs.map((p) => p.name);
    const cfSafeNames = cfNames.filter((n) => !isAiBlocked(n));
    const cfAiMembers = cfSafeNames.length > 0 ? cfSafeNames : cfNames;

    if (existingGroups.length > 0) {
      // 保留原生策略组结构与命名，仅做测速降频与 lazy 省请求优化
      config["proxy-groups"] = existingGroups.map((g) => {
        if (!g || typeof g !== "object") return g;
        const gType = String(g.type || "").toLowerCase();
        if (gType === "url-test") {
          return Object.assign({}, g, {
            url: g.url || testUrl,
            interval: 300,
            timeout: 3000,
            tolerance: 80,
            "max-failed-times": 2,
            lazy: true,
          });
        }
        if (gType === "fallback" || gType === "load-balance") {
          return Object.assign({}, g, {
            url: g.url || testUrl,
            interval: 300,
            timeout: 3000,
            "max-failed-times": 2,
            lazy: true,
          });
        }
        return g;
      });
    } else {
      config["proxy-groups"] = [
        {
          name: MAIN_GROUP,
          type: "select",
          proxies: ["♻️ 自动选择", "🔯 故障转移", "DIRECT", ...cfNames],
        },
        {
          name: "♻️ 自动选择",
          type: "url-test",
          url: testUrl,
          interval: 600,
          tolerance: 50,
          lazy: true,
          proxies: cfNames,
        },
        {
          name: "🔯 故障转移",
          type: "fallback",
          url: testUrl,
          interval: 600,
          lazy: true,
          proxies: cfNames,
        },
      ];
    }

    // 注入独立 🤖 AI 专用组（绝不含 DIRECT，且不把自动测速放首位防误选低延迟 HKG）
    if (!config["proxy-groups"].some((g) => g && g.name === AI_GROUP)) {
      const insertAt = Math.min(1, config["proxy-groups"].length);
      config["proxy-groups"].splice(insertAt, 0, {
        name: AI_GROUP,
        type: "select",
        proxies: [
          ...cfAiMembers,
          ...(config["proxy-groups"].some((g) => g && g.name === "♻️ 自动选择") ? ["♻️ 自动选择"] : []),
          ...(config["proxy-groups"].some((g) => g && g.name === "🔯 故障转移") ? ["🔯 故障转移"] : []),
        ],
      });
    }

    const groupNames = new Set(
      config["proxy-groups"].map((g) => g && g.name).filter(Boolean)
    );
    const ipCheckTarget = groupNames.has(MAIN_GROUP) ? MAIN_GROUP : config["proxy-groups"][0].name;

    // 保留全部原生规则（绝不把 🎯 全球直连 / 🛑 全球拦截 / ☁️ CloudFlareCDN 误改写为代理）
    const cleanedExisting = (Array.isArray(config.rules) ? config.rules : []).filter(
      (r) => typeof r === "string" && !shouldDropRule(r)
    );

    const cfPrependRules = [
      ...commonPrependRules,
      // AI 规则置顶走独立 🤖 AI 专用组，避免被 CloudFlareCDN / 通用 google 规则或主出口切换拖到受限地区
      ...buildAiRules(AI_GROUP),
      `DOMAIN-SUFFIX,browserleaks.com,${ipCheckTarget}`,
      `DOMAIN-SUFFIX,ipleak.net,${ipCheckTarget}`,
      `DOMAIN-SUFFIX,whoer.net,${ipCheckTarget}`,
    ];

    config.rules = [...cfPrependRules, ...cleanedExisting];
    return config;
  }

  // === 模式 1：商业地区机场（轻语机场等） ===
  const allProxies = proxyObjs.map((p) => p.name);

  const isSG = (n) => /新加坡|\bSG\b/i.test(n) && !isInfo(n);
  const isUS = (n) => /美国|\bUS\b/i.test(n) && !isInfo(n);
  const isJP = (n) => /日本|\bJP\b/i.test(n) && !isInfo(n);
  const isTW = (n) => /台湾|\bTW\b/i.test(n) && !isInfo(n);
  const isHalf = (n) => /x0\.5/i.test(n);
  const isHigh = (n) => /x[2-9]|x\d{2,}/i.test(n);
  const uniq = (arr) => [...new Set(arr)];
  const nonEmpty = (arr, fallback) => (arr.length > 0 ? arr : fallback);

  const usableNames = allProxies.filter((n) => !isInfo(n));
  const anyUsable = nonEmpty(usableNames, ["DIRECT"]);

  // AI 安全白名单：严格剔除香港/澳门/大陆/俄等受限地区，且绝不包含 DIRECT 或 🚀 节点选择
  const aiSafeAll = usableNames.filter((n) => !isAiBlocked(n));
  const sgAll = allProxies.filter(isSG);
  const usAll = allProxies.filter(isUS);
  const jpAll = allProxies.filter(isJP);
  const twAll = allProxies.filter(isTW);
  const sgHalf = sgAll.filter(isHalf);
  const usHalf = usAll.filter(isHalf);
  const jpHalf = jpAll.filter(isHalf);
  const sg1x = sgAll.filter((n) => !isHalf(n) && !isHigh(n));
  const us1x = usAll.filter((n) => !isHalf(n) && !isHigh(n));
  const jp1x = jpAll.filter((n) => !isHalf(n) && !isHigh(n));
  const tw1x = twAll.filter((n) => !isHalf(n) && !isHigh(n));
  const sgHigh = sgAll.filter(isHigh);
  const usHigh = usAll.filter(isHigh);
  const jpHigh = jpAll.filter(isHigh);
  const twHigh = twAll.filter(isHigh);
  const otherRegions = allProxies.filter((n) => !isSG(n) && !isUS(n) && !isInfo(n));

  // 严格按低倍率在前、4x 专线在后的顺序构造 fallback 队列
  const sgLowToHigh = uniq([...sg1x, ...sgHalf, ...sgHigh]);
  const usLowToHigh = uniq([...us1x, ...usHalf, ...usHigh]);
  const saverLowToHigh = uniq([
    ...sgHalf,
    ...usHalf,
    ...sg1x,
    ...us1x,
    ...sgHigh,
    ...usHigh,
  ]);
  // AI 自动故障转移队列：新美 1x BGP → 日台 1x BGP → 0.5x → 4x 专线（绝不碰港/澳/中/俄）
  const aiAutoChain = uniq([
    ...sg1x, ...us1x,
    ...jp1x, ...tw1x,
    ...sgHalf, ...usHalf, ...jpHalf,
    ...sgHigh, ...usHigh, ...jpHigh, ...twHigh,
    ...aiSafeAll,
  ]);

  const MEDIA_GROUP = "🎬 流媒体";
  const SG_AUTO_GROUP = "🇸🇬 新加坡 (低倍→4x)";
  const US_AUTO_GROUP = "🇺🇸 美国 (低倍→4x)";
  const SAVER_GROUP = "⚡ 省流优先 (0.5x→4x)";
  const SG_MANUAL_GROUP = "🇸🇬 新加坡 (手选)";
  const US_MANUAL_GROUP = "🇺🇸 美国 (手选)";
  const OTHER_GROUP = "🌐 其他地区";

  const oldGroupNames = new Set(
    Array.isArray(config["proxy-groups"])
      ? config["proxy-groups"].map((g) => g && g.name).filter(Boolean)
      : []
  );

  config["proxy-groups"] = [
    {
      name: MAIN_GROUP,
      type: "select",
      proxies: [
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SAVER_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        OTHER_GROUP,
        "DIRECT",
      ],
    },
    {
      // 严禁包含 DIRECT / 🌐 其他地区(含港) / 🚀 节点选择，防止误切主出口把 AI 拖进受限区
      name: AI_GROUP,
      type: "select",
      proxies: [
        AI_AUTO_GROUP,
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        AI_SAFE_GROUP,
      ],
    },
    {
      name: AI_AUTO_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(aiAutoChain, nonEmpty(aiSafeAll, anyUsable)),
    },
    {
      name: AI_SAFE_GROUP,
      type: "select",
      proxies: nonEmpty(aiSafeAll, anyUsable),
    },
    {
      name: MEDIA_GROUP,
      type: "select",
      proxies: [
        SAVER_GROUP,
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        OTHER_GROUP,
      ],
    },
    {
      name: SG_AUTO_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(sgLowToHigh, anyUsable),
    },
    {
      name: US_AUTO_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(usLowToHigh, anyUsable),
    },
    {
      name: SAVER_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(saverLowToHigh, anyUsable),
    },
    {
      name: SG_MANUAL_GROUP,
      type: "select",
      proxies: nonEmpty(sgAll, anyUsable),
    },
    {
      name: US_MANUAL_GROUP,
      type: "select",
      proxies: nonEmpty(usAll, anyUsable),
    },
    {
      name: OTHER_GROUP,
      type: "select",
      proxies: nonEmpty(otherRegions, anyUsable),
    },
  ];

  const prependRules = [
    ...commonPrependRules,
    // Tailscale 控制面与中继走主出口（避免国内直连被拦截），ts.net / 100.64.0.0/10 保持 DIRECT
    `DOMAIN-SUFFIX,tailscale.com,${MAIN_GROUP}`,
    `DOMAIN-SUFFIX,tailscale.io,${MAIN_GROUP}`,
    // YouTube 与 Google 必须同出口，避免触发 google.com/sorry 时出现 IP1 ≠ IP2 死锁
    `GEOSITE,youtube,${MAIN_GROUP}`,
    // 其余流媒体自动分流到省流优先组（0.5x → 1x → 4x 兜底）
    `GEOSITE,netflix,${MEDIA_GROUP}`,
    `GEOSITE,spotify,${MEDIA_GROUP}`,
    `GEOSITE,twitch,${MEDIA_GROUP}`,
    `DOMAIN-SUFFIX,vimeo.com,${MEDIA_GROUP}`,

    // IP/隐私检测站强制走主代理，避免被 GeoSite:cn 误判直连
    `DOMAIN-SUFFIX,browserleaks.com,${MAIN_GROUP}`,
    `DOMAIN-SUFFIX,ipleak.net,${MAIN_GROUP}`,
    `DOMAIN-SUFFIX,whoer.net,${MAIN_GROUP}`,

    // 全量 AI 与 Antigravity / Google APIs 锁定 AI 专用安全组（排除港/澳/中/俄/直连）
    ...buildAiRules(AI_GROUP),
  ];

  // 保护语义直连/拦截旧组，不误改写为代理
  const preserveDirect = new Set(["🎯 全球直连", "DIRECT"]);
  const preserveReject = new Set(["🛑 全球拦截", "REJECT", "REJECT-DROP"]);

  const rewriteTarget = (rule) => {
    const parts = rule.split(",");
    if (parts.length >= 2) {
      let targetIdx = parts.length - 1;
      if (parts[targetIdx].trim() === "no-resolve" && parts.length >= 3) {
        targetIdx = parts.length - 2;
      }
      const tgt = parts[targetIdx];
      if (preserveDirect.has(tgt)) {
        parts[targetIdx] = "DIRECT";
      } else if (preserveReject.has(tgt)) {
        parts[targetIdx] = "REJECT";
      } else if (oldGroupNames.has(tgt)) {
        parts[targetIdx] = MAIN_GROUP;
      }
      return parts.join(",");
    }
    return rule;
  };

  const cleanedExisting = (Array.isArray(config.rules) ? config.rules : [])
    .filter((r) => typeof r === "string" && !shouldDropRule(r))
    .map(rewriteTarget);

  const hasGeositeCn = cleanedExisting.some((r) => /^GEOSITE,cn,DIRECT/i.test(r));
  if (!hasGeositeCn) {
    const insertIdx = cleanedExisting.findIndex((r) => /^(GEOIP,CN|MATCH),/i.test(r));
    if (insertIdx !== -1) {
      cleanedExisting.splice(insertIdx, 0, "GEOSITE,cn,DIRECT");
    } else {
      cleanedExisting.push("GEOSITE,cn,DIRECT");
    }
  }

  config.rules = [...prependRules, ...cleanedExisting];

  return config;
}
