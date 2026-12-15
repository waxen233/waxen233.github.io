/* 星音回廊 — 三职业动作肉鸽引擎（15件遗器 + 5大隐藏流派自由探索 + 高阶2D加法特效） */
(function () {
  'use strict'

  var RANK_API = 'https://halo.waxen233.top/rank-api'
  var BEST_KEY = 'waxen-anon-quest-best-v2'
  var SAVE_KEY = 'waxen-anon-quest-save-v5'
  var UNLOCK_KEY = 'waxen-anon-quest-mygo-unlocked'
  var MUTE_KEY = 'waxen-anon-quest-mute'
  var NAME_KEY = 'waxen-anon-quest-name'

  var ARENA_W = 960
  var ARENA_H = 580
  var WALL_T = 36
  var ULT_CIRC = 238.76
  var MAX_RELIC_SLOTS = 6

  /* ---- 三位可选角色 ---- */
  var CHARS = {
    anon: {
      id: 'anon', name: '千早爱音', title: '星光剑舞', avatar: '/img/play/chars/anon.webp',
      accent: '#f6a4be', rgb: '246, 164, 190', ultName: '星海安可',
      hp: 100, shield: 0, speed: 246, crit: 0.12,
      hairMain: '#f6a4be', hairBack: '#df7d9e', eyeColor: '#4c3040', outfit: '#243154'
    },
    mutsumi: {
      id: 'mutsumi', name: '若叶睦', title: '幽弦游侠', avatar: '/img/play/chars/mutsumi.webp',
      accent: '#74d99f', rgb: '116, 217, 159', ultName: '静默独奏',
      hp: 85, shield: 0, speed: 270, crit: 0.18,
      hairMain: '#86d8a8', hairBack: '#5da97e', eyeColor: '#b59a4a', outfit: '#1e2c36'
    },
    sakiko: {
      id: 'sakiko', name: '丰川祥子', title: '月光键师', avatar: '/img/play/chars/sakiko.webp',
      accent: '#8ec5ff', rgb: '142, 197, 255', ultName: '月下终章',
      hp: 100, shield: 25, speed: 228, crit: 0.15,
      hairMain: '#97c4f7', hairBack: '#6898d4', eyeColor: '#b08b3c', outfit: '#1a2346'
    }
  }

  /* ---- 15 件邦邦主题遗器（暗含 5 大隐藏流派，界面绝不向玩家剧透流派归属，由玩家自行探索组合！） ---- */
  var RELICS = [
    /* 暗藏流派：弹反/残影 (parry) */
    { id: 'esp_anon', icon: '🎸', rarity: 'rare', _arch: 'parry', name: 'ESP 定制吉他', desc: '暴击率 +14%，每次暴击向前斩出一道穿透星光音刃' },
    { id: 'pick_star', icon: '✦', rarity: 'rare', _arch: 'parry', name: '星形拨片', desc: '弹反或震碎红刺时回复 12 能量并放出 4 枚金星反击弹' },
    { id: 'reverb_pedal', icon: '◎', rarity: 'legendary', _arch: 'parry', name: '混响延迟踏板', desc: '每次攻击 0.24 秒后在原地引发 55% 伤害的延迟残响' },

    /* 暗藏流派：召唤/舞台 (summon) */
    { id: 'amp_turret', icon: '🔊', rarity: 'legendary', _arch: 'summon', name: 'LIVE 悬浮音箱', desc: '召唤浮游音箱环绕身旁，每 0.85 秒自动发射音符脉冲弹' },
    { id: 'haruhikage_score', icon: '♫', rarity: 'legendary', _arch: 'summon', name: '春日影乐谱', desc: '两枚金色守护音符环绕周身自动切割近身敌人与红刺，大招伤害 +35%' },
    { id: 'live_ticket', icon: '🎫', rarity: 'rare', _arch: 'summon', name: 'RiNG 演出门票', desc: '每 5.5 秒召唤一道星影替身自动追击附近敌人并引爆范围音浪' },

    /* 暗藏流派：雷鸣/过载 (storm) */
    { id: 'arc_pedal', icon: '⚡', rarity: 'rare', _arch: 'storm', name: '过载电弧单块', desc: '命中时有 35% 概率触发锯齿闪电链弹射至附近敌人，大招充能 +20%' },
    { id: 'sakiko_keys', icon: '🎹', rarity: 'legendary', _arch: 'storm', name: '月下管风琴键', desc: '基础伤害 +24%，每第 4 次攻击自动在敌人头顶降下锯齿落雷' },
    { id: 'taki_sticks', icon: '🥁', rarity: 'rare', _arch: 'storm', name: '立希的鼓棒', desc: '攻击速度 +22%，大招能量获取速度 +28%' },

    /* 暗藏流派：护盾/续航 (aegis) */
    { id: 'tomori_bandaid', icon: '🩹', rarity: 'legendary', _arch: 'aegis', name: '灯的创可贴', desc: '最大生命 +25；受到致命伤时触发「不散之约」回 60 血并清空弹幕（每局 1 次）' },
    { id: 'matcha_parfait', icon: '🍨', rarity: 'rare', _arch: 'aegis', name: '乐奈的抹茶芭菲', desc: '移速 +15%、攻速 +12%，每通关一座庭院自动回复 20 点生命' },
    { id: 'sakiko_ribbon', icon: '🎀', rarity: 'rare', _arch: 'aegis', name: '月蓝发带', desc: '每 9 秒自动生成 20 点护盾，持盾状态下伤害提升 20%' },

    /* 暗藏流派：寒弦/疾走 (frost) */
    { id: 'mutsumi_guitar', icon: '🌿', rarity: 'rare', _arch: 'frost', name: '温室古典吉他', desc: '弹道额外穿透 +1，命中使敌人进入 2 秒减速状态' },
    { id: 'cucumber_charm', icon: '🥒', rarity: 'rare', _arch: 'frost', name: '小黄瓜挂饰', desc: '闪避冷却缩短 22%，每次闪避在起点引爆翡翠震波并减速周围敌人' },
    { id: 'soyo_bass', icon: '🎻', rarity: 'legendary', _arch: 'frost', name: '低音共鸣弦', desc: '对处于减速状态的敌人伤害额外 +45%，暴击率 +10%' }
  ]

  /* ---- 14 种普通/稀有/传说星音祝福 ---- */
  var BOONS = [
    { id: 'haste', name: '疾弦节拍', rarity: 'common', desc: '攻击速度提升 18%' },
    { id: 'might', name: '强音共鸣', rarity: 'common', desc: '全部攻击与技能伤害提升 22%' },
    { id: 'agility', name: '轻盈步法', rarity: 'common', desc: '移动速度提升 13%，闪避冷却缩短 15%' },
    { id: 'reach', name: '广域扩音', rarity: 'common', desc: '斩击弧度、箭矢穿透与法阵范围扩大 20%' },
    { id: 'charge', name: '星辉蓄能', rarity: 'common', desc: '大招能量获取速度提升 35%' },
    { id: 'vitality', name: '暖光余韵', rarity: 'common', desc: '最大生命 +25 并立即回复 25 点生命' },
    { id: 'crit', name: '暴击狂想', rarity: 'rare', desc: '暴击率 +16%，暴击伤害额外 +35%' },
    { id: 'split', name: '音符分裂', rarity: 'rare', desc: '每次普攻额外迸发 2 枚散射星光音符' },
    { id: 'lightning', name: '链式雷鸣', rarity: 'rare', desc: '命中时有 35% 概率触发锯齿闪电链弹射至附近 2 名敌人' },
    { id: 'dashbomb', name: '残影爆破', rarity: 'rare', desc: '闪避在起点引爆星光冲击波，震碎周围红刺并造成范围伤害' },
    { id: 'aegis', name: '月影护盾', rarity: 'rare', desc: '立即获得 25 点护盾，且今后每关开局自动补充 25 点护盾' },
    { id: 'vamp', name: '生命回响', rarity: 'legendary', desc: '每击杀 5 名敌人回复 12 点生命，且伤害额外 +15%' },
    { id: 'overdrive', name: '终曲过载', rarity: 'legendary', desc: '大招伤害 +50%，释放大招后 4 秒内攻速 +45%' },
    { id: 'doublecast', name: '双重奏鸣', rarity: 'legendary', desc: '每次攻击有 35% 概率触发双倍连击且必定暴击' }
  ]

  var RARITY_LABEL = { common: '普通', rare: '稀有', legendary: '传说' }

  /* ---- 10 座基础庭院模板 ---- */
  var STAGE_TEMPLATES = [
    {
      name: '初登夜台', banner: '猩红菱刺是敌方弹幕，可挥斩弹反或闪避；满能量按 Q 放大招',
      pillars: [], hazards: 0,
      waves: [[
        { type: 'slime', x: 240, y: 170 }, { type: 'slime', x: 720, y: 170 },
        { type: 'slime', x: 300, y: 360 }, { type: 'slime', x: 660, y: 360 },
        { type: 'wisp', x: 480, y: 130 }
      ]]
    },
    {
      name: '音符回廊', banner: '双石柱回廊，利用掩体躲避红刺并积攒大招能量',
      pillars: [{ x: 300, y: 256, w: 56, h: 56 }, { x: 604, y: 256, w: 56, h: 56 }], hazards: 0,
      waves: [[
        { type: 'slime', x: 220, y: 180 }, { type: 'slime', x: 740, y: 180 },
        { type: 'wisp', x: 210, y: 390 }, { type: 'wisp', x: 750, y: 390 },
        { type: 'stalker', x: 480, y: 135 }
      ]]
    },
    {
      name: '暗礁石庭', banner: '留意影袭者的血红蓄力轨迹，及时闪避反打',
      pillars: [
        { x: 240, y: 165, w: 52, h: 52 }, { x: 668, y: 165, w: 52, h: 52 },
        { x: 240, y: 360, w: 52, h: 52 }, { x: 668, y: 360, w: 52, h: 52 }
      ], hazards: 0,
      waves: [[
        { type: 'stalker', x: 180, y: 270 }, { type: 'stalker', x: 780, y: 270 },
        { type: 'wisp', x: 480, y: 130 }, { type: 'slime', x: 390, y: 210 }, { type: 'slime', x: 570, y: 210 }
      ]]
    },
    {
      name: '裂变暗影', banner: '紫色裂变核被击破后会分裂成两只暗影，注意双波次增援',
      pillars: [{ x: 452, y: 262, w: 56, h: 56 }], hazards: 0,
      waves: [
        [{ type: 'splitter', x: 260, y: 170 }, { type: 'splitter', x: 700, y: 170 }, { type: 'wisp', x: 480, y: 130 }],
        [{ type: 'stalker', x: 190, y: 180 }, { type: 'stalker', x: 770, y: 180 }, { type: 'splitter', x: 480, y: 150 }, { type: 'slime', x: 300, y: 360 }, { type: 'slime', x: 660, y: 360 }]
      ]
    },
    {
      name: '守门者 失谐之影', banner: '中场头目登场！善用 Q / E 大招与遗器组合压制',
      pillars: [{ x: 220, y: 260, w: 52, h: 52 }, { x: 688, y: 260, w: 52, h: 52 }], hazards: 1,
      waves: [[{ type: 'midboss', x: 480, y: 185 }, { type: 'wisp', x: 190, y: 140 }, { type: 'wisp', x: 770, y: 140 }]]
    },
    {
      name: '失谐音塔', banner: '优先击毁发射旋转红刃弹幕的失谐音塔',
      pillars: [{ x: 320, y: 175, w: 48, h: 48 }, { x: 592, y: 175, w: 48, h: 48 }], hazards: 1,
      waves: [
        [{ type: 'turret', x: 220, y: 165 }, { type: 'turret', x: 740, y: 165 }, { type: 'stalker', x: 480, y: 145 }, { type: 'slime', x: 320, y: 350 }, { type: 'slime', x: 640, y: 350 }],
        [{ type: 'turret', x: 480, y: 150 }, { type: 'splitter', x: 240, y: 260 }, { type: 'splitter', x: 720, y: 260 }, { type: 'wisp', x: 480, y: 330 }]
      ]
    },
    {
      name: '落雷乐章', banner: '警惕地面暗红预警圈，在落雷劈下前迅速位移',
      pillars: [{ x: 250, y: 260, w: 48, h: 48 }, { x: 662, y: 260, w: 48, h: 48 }], hazards: 2,
      waves: [
        [{ type: 'stalker', x: 200, y: 150 }, { type: 'stalker', x: 760, y: 150 }, { type: 'wisp', x: 360, y: 140 }, { type: 'wisp', x: 600, y: 140 }, { type: 'splitter', x: 480, y: 200 }],
        [{ type: 'turret', x: 200, y: 390 }, { type: 'turret', x: 760, y: 390 }, { type: 'stalker', x: 480, y: 140 }, { type: 'slime', x: 340, y: 220 }, { type: 'slime', x: 620, y: 220 }]
      ]
    },
    {
      name: '迷雾围奏', banner: '四方合围，靠遗器搭配与大招打开缺口',
      pillars: [{ x: 448, y: 254, w: 64, h: 64 }], hazards: 2,
      waves: [
        [{ type: 'turret', x: 180, y: 140 }, { type: 'turret', x: 780, y: 140 }, { type: 'splitter', x: 220, y: 380 }, { type: 'splitter', x: 740, y: 380 }, { type: 'stalker', x: 480, y: 130 }],
        [{ type: 'stalker', x: 190, y: 260 }, { type: 'stalker', x: 770, y: 260 }, { type: 'wisp', x: 300, y: 140 }, { type: 'wisp', x: 660, y: 140 }, { type: 'splitter', x: 480, y: 140 }, { type: 'slime', x: 480, y: 390 }]
      ]
    },
    {
      name: '终幕前夜', banner: '最终战前的试炼，保持血量与满槽大招',
      pillars: [
        { x: 240, y: 170, w: 48, h: 48 }, { x: 672, y: 170, w: 48, h: 48 },
        { x: 240, y: 360, w: 48, h: 48 }, { x: 672, y: 360, w: 48, h: 48 }
      ], hazards: 2,
      waves: [
        [{ type: 'turret', x: 480, y: 140 }, { type: 'splitter', x: 200, y: 260 }, { type: 'splitter', x: 760, y: 260 }, { type: 'stalker', x: 350, y: 150 }, { type: 'stalker', x: 610, y: 150 }],
        [{ type: 'turret', x: 210, y: 135 }, { type: 'turret', x: 750, y: 135 }, { type: 'stalker', x: 210, y: 420 }, { type: 'stalker', x: 750, y: 420 }, { type: 'wisp', x: 480, y: 140 }, { type: 'splitter', x: 480, y: 260 }]
      ]
    },
    {
      name: '终幕 夜湖星魔', banner: '最终演出！击败夜湖星魔解锁 MyGO 彩蛋站与困难 10 关',
      pillars: [
        { x: 240, y: 175, w: 46, h: 46 }, { x: 674, y: 175, w: 46, h: 46 },
        { x: 240, y: 365, w: 46, h: 46 }, { x: 674, y: 365, w: 46, h: 46 }
      ], hazards: 2,
      waves: [[{ type: 'boss', x: 480, y: 175 }, { type: 'wisp', x: 200, y: 140 }, { type: 'wisp', x: 760, y: 140 }]]
    }
  ]

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }
  function hypot(dx, dy) { return Math.sqrt(dx * dx + dy * dy) }
  function angleDiff(a, b) {
    var d = b - a
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    return d
  }

  function makeLightningPoints(x1, y1, x2, y2, segs, jitter) {
    var pts = [{ x: x1, y: y1 }]
    var dx = x2 - x1, dy = y2 - y1, len = hypot(dx, dy) || 1
    var nx = -dy / len, ny = dx / len
    for (var i = 1; i < segs; i++) {
      var t = i / segs, off = (Math.random() - 0.5) * jitter
      pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off })
    }
    pts.push({ x: x2, y: y2 })
    return pts
  }

  /* ---- 古早 8-bit/16-bit 像素图标编译器（12x12 crispEdges SVG，零外链） ---- */
  var PX_PAL = {
    k: '#130e24', // 古早深紫黑描边
    w: '#fff9f0', // 高光白
    r: '#e63b60', // 像素红
    p: '#f698ba', // 草莓粉
    P: '#c85082', // 暗粉
    y: '#ffd866', // 像素金黄
    o: '#e88b35', // 复古橙
    g: '#6ad98a', // 抹茶/翡翠绿
    G: '#328c59', // 暗绿
    b: '#70b8ff', // 月光蓝
    B: '#3668b8', // 深蓝
    c: '#7cf2ec', // 像素青
    v: '#b17aff', // 魔法紫
    s: '#c8d4e6', // 铁银
    S: '#74829e', // 暗铁
    n: '#a86b42', // 木棕
    N: '#6b3e24', // 深木棕
    d: '#353d56'  // 炭灰
  }

  var PX_SPRITES = {
    /* 14 种星音祝福古早像素图标 */
    haste: [
      '....kkkk....',
      '...kccwkk...',
      '..kcwwkck...',
      '...kkkck....',
      '.....kck....',
      '....kkck....',
      '...kccck....',
      '..kcyyck....',
      '..kccyck....',
      '...kkkk.....',
      '............',
      '............'
    ],
    might: [
      '........kkk.',
      '.......kwwk.',
      '......kwsSk.',
      '.....kwsSk..',
      '....kwsSk...',
      '..kkwsSk....',
      '.kyykkSk....',
      '..kknykk....',
      '..knnk......',
      '.kykk.......',
      '.kk.........',
      '............'
    ],
    agility: [
      '.....kkkk...',
      '....kwwck...',
      '...kcckk....',
      '..kkkk......',
      '..kbbk..kk..',
      '..kbbk.kwwk.',
      '..kbbkkwck..',
      '..kbbbbkk...',
      '.kBBBBbbk...',
      '.kyyBBBBk...',
      '.kkkkkkkk...',
      '............'
    ],
    reach: [
      '.......kk...',
      '......kyk.k.',
      '.....kyyk.ck',
      '..kkkyyyk..k',
      '.kssyyyyk.ck',
      '.kssyyyyk..k',
      '..kkkyyyk.ck',
      '.....kyyk.k.',
      '....knkyk...',
      '...knnk.....',
      '...kkk......',
      '............'
    ],
    charge: [
      '....kkkk....',
      '....kssk....',
      '.....kk.....',
      '...kkbbkk...',
      '..kbwwwwbk..',
      '..kbwyywbk..',
      '..kbyyyybk..',
      '..kbbccbbk..',
      '..kBBBBBBk..',
      '...kkkkkk...',
      '............',
      '............'
    ],
    vitality: [
      '............',
      '..kkk..kkk..',
      '.krrrkkrppk.',
      'krwrrrrrrprk',
      'krwrrrrrrrrk',
      'krrrrrrrrrrk',
      '.krrrrrrrrk.',
      '..krrrrrrk..',
      '...krrrrk...',
      '....krrk....',
      '.....kk.....',
      '............'
    ],
    crit: [
      '.....kk.....',
      '....kyyk....',
      '....kwwk....',
      '.kk.kyyk.kk.',
      'kyykkwwkkyyk',
      '.kkwwyywwkk.',
      '..krrwwrrk..',
      '.krrkwwkrrk.',
      '..kk.kk.kk..',
      '....krrk....',
      '.....kk.....',
      '............'
    ],
    split: [
      '.....kk.....',
      '....kppk....',
      '...kpwwpk...',
      '....kppk....',
      '.kk..kk..kk.',
      'kcck....kppk',
      'kcwk....kpwk',
      '.kk..kk..kk.',
      '....kyyk....',
      '...kywwyk...',
      '....kkkk....',
      '............'
    ],
    lightning: [
      '......kkk...',
      '.....kyyk...',
      '....kywk....',
      '...kywk.....',
      '..kywyyyyk..',
      '..kkkkywk...',
      '.....kywk...',
      '....kywk....',
      '...kyyk.....',
      '..kyyk......',
      '..kkk.......',
      '............'
    ],
    dashbomb: [
      '.......kyk..',
      '......kork..',
      '.....kk.....',
      '...kkddkk...',
      '..kdswdddk..',
      '..kdwddddk..',
      '..kddddddk..',
      '..kddddddk..',
      '..kddSSddk..',
      '...kkkkkk...',
      '............',
      '............'
    ],
    aegis: [
      '..kkkkkkkk..',
      '.ksbwwwwbsk.',
      '.ksbbbbbbSk.',
      '.ksbbwwbbSk.',
      '.ksbbwwbbSk.',
      '.ksbbbbbbSk.',
      '..ksBBBBsk..',
      '...ksBBsk...',
      '....kssk....',
      '.....kk.....',
      '............',
      '............'
    ],
    vamp: [
      '..kkkkkkkk..',
      '.kyrrrrrryk.',
      '.kyrwwrrryk.',
      '..kyrrrryk..',
      '...kyyyyk...',
      '....kyyk....',
      '....kyyk....',
      '...koyyok...',
      '..kyyyyyyk..',
      '..kkkkkkkk..',
      '............',
      '............'
    ],
    overdrive: [
      '............',
      '.k...kk...k.',
      'kyk.kwwk.kyk',
      'kyykkyykkyyk',
      'kyryyyyyyryk',
      'kyyyyyyyyyyk',
      '.koooooooook',
      '.kyyyyyyyyk.',
      '.kkkkkkkkkk.',
      '............',
      '............',
      '............'
    ],
    doublecast: [
      '...kk.......',
      '..kyyk......',
      '.kywwyk..kk.',
      '..kyyk..kppk',
      '...kk..kpwwp',
      '.......kppk.',
      '..kk....kk..',
      '.kppk..kyyk.',
      'kpwwpk.kywyk',
      '.kppk...kyk.',
      '..kk.....k..',
      '............'
    ],
    /* 15 件邦邦主题遗器古早像素图标 */
    esp_anon: [
      '.........kk.',
      '........kpk.',
      '.......knk..',
      '......knk...',
      '....kknk....',
      '...kpppk....',
      '..kppwppk...',
      '..kpwppPk...',
      '.kppPPPpk...',
      '.kPPPPkk....',
      '..kkkk......',
      '............'
    ],
    pick_star: [
      '.....kk.....',
      '....kyyk....',
      '...kywwyk...',
      '.kkyyyyyykk.',
      'kyywwyywwyyk',
      '.kkyyyyyykk.',
      '..kyyPPyyk..',
      '..kyk..kyk..',
      '..kk....kk..',
      '............',
      '............',
      '............'
    ],
    reverb_pedal: [
      '..kkkkkkkk..',
      '.kvvvvvvvvk.',
      '.kvwwvvwwvk.',
      '.kvvvvvvvvk.',
      '.kvkddddkvk.',
      '.kvkdkkdkvk.',
      '.kvkdkkdkvk.',
      '.kvkddddkvk.',
      '.kvvryyvvvk.',
      '..kkkkkkkk..',
      '............',
      '............'
    ],
    amp_turret: [
      '.kkkkkkkkkk.',
      '.kddddddddk.',
      '.kdyyccyydk.',
      '.kdkkkkkkdk.',
      '.kdkSwwSkdk.',
      '.kdkwccwkdk.',
      '.kdkSwwSkdk.',
      '.kdkkkkkkdk.',
      '.kddddddddk.',
      '.kkkkkkkkkk.',
      '............',
      '............'
    ],
    haruhikage_score: [
      '..kkkkkkkk..',
      '.kwwwwwwwwk.',
      '.kwyywwyywk.',
      '.kwwwwkwwwk.',
      '.kwkkwkwwwk.',
      '.kwkwwkwwwk.',
      '.kwkwwkkwwk.',
      '.kwwwwkkwwk.',
      '.kwwyyyywwk.',
      '..kkkkkkkk..',
      '............',
      '............'
    ],
    live_ticket: [
      '............',
      '.kkkkkkkkkk.',
      'kppppkkppppk',
      'kpwwpkppwwpk',
      '.kpppkpppk..',
      'kppppkkppppk',
      'kpPppkppPppk',
      '.kkkkkkkkkk.',
      '............',
      '............',
      '............',
      '............'
    ],
    arc_pedal: [
      '..kkkkkkkk..',
      '.kbbbbbbbbk.',
      '.kbbkyykbbk.',
      '.kbkywkbbbk.',
      '.kbywyykbbk.',
      '.kbbkywkbbk.',
      '.kbbkykbbbk.',
      '.kbkddddkbk.',
      '.kbbbbbbbbk.',
      '..kkkkkkkk..',
      '............',
      '............'
    ],
    sakiko_keys: [
      '............',
      '.kkkkkkkkkk.',
      '.kwkwkwkwkwk',
      '.kwkwkwkwkwk',
      '.kwkwkwkwkwk',
      '.kwwwwwwwwwk',
      '.kbbbbbbbbbk',
      '.kBBBBBBBBBk',
      '.kkkkkkkkkk.',
      '............',
      '............',
      '............'
    ],
    taki_sticks: [
      '.kk......kk.',
      'kyyk....kyyk',
      '.knnk..knnk.',
      '..knnkknnk..',
      '...knnnnk...',
      '....knnk....',
      '...knnnnk...',
      '..knnkknnk..',
      '.knnk..knnk.',
      '.kkk....kkk.',
      '............',
      '............'
    ],
    tomori_bandaid: [
      '............',
      '............',
      '..kkkkkkkk..',
      '.kpoowwoopk.',
      'kpookwwkoopk',
      'kpookwwkoopk',
      '.kpoowwoopk.',
      '..kkkkkkkk..',
      '............',
      '............',
      '............',
      '............'
    ],
    matcha_parfait: [
      '....krrk....',
      '...kggggk...',
      '..kgwggggk..',
      '..kwwwwwwk..',
      '..kggggggk..',
      '...kGggGk...',
      '...ksswsk...',
      '....kssk....',
      '...kssssk...',
      '...kkkkkk...',
      '............',
      '............'
    ],
    sakiko_ribbon: [
      '............',
      '.kkk....kkk.',
      'kbbbk..kbbbk',
      'kbwbkkkkbwbk',
      'kbbbkyykbbbk',
      '.kkkkyykkkk.',
      '...kbbkbbk..',
      '..kbbk..kbbk',
      '..kBk....kBk',
      '..kk......kk',
      '............',
      '............'
    ],
    mutsumi_guitar: [
      '.........kk.',
      '........kNk.',
      '.......knk..',
      '......knk...',
      '....kknk....',
      '...kgggk....',
      '..kggkggk...',
      '..kgkGggk...',
      '.kggGGGgk...',
      '.kGGGGkk....',
      '..kkkk......',
      '............'
    ],
    cucumber_charm: [
      '.......kkk..',
      '......kggk..',
      '.....kgwgk..',
      '....kggGgk..',
      '...kggGgk...',
      '..kgwGgk....',
      '..kggGgk....',
      '.kggGGk.....',
      '.kGGGk......',
      '..kkk.......',
      '............',
      '............'
    ],
    soyo_bass: [
      '.........kk.',
      '........kyk.',
      '.......knk..',
      '......knk...',
      '....kknk....',
      '...kyyyk....',
      '..kyywoyk...',
      '..kywoyyk...',
      '.koyoooyk...',
      '.kNnnnkk....',
      '..kkkk......',
      '............'
    ]
  }

  var pxIconCache = {}
  function getPixelIcon(id) {
    if (pxIconCache[id]) return pxIconCache[id]
    var rows = PX_SPRITES[id] || PX_SPRITES.crit
    var rects = []
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y]
      for (var x = 0; x < row.length; x++) {
        var ch = row[x]
        var col = PX_PAL[ch]
        if (col) rects.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"/>')
      }
    }
    var svg = '<svg class="aq-px-ico" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + rects.join('') + '</svg>'
    pxIconCache[id] = svg
    return svg
  }
  function findRelic(id) {
    for (var i = 0; i < RELICS.length; i++) if (RELICS[i].id === id) return RELICS[i]
    return null
  }

  /* ---- Web Audio 音效 ---- */
  function createAudio() {
    var ctx = null, muted = false
    try { muted = localStorage.getItem(MUTE_KEY) === '1' } catch (e) {}
    function ensure() {
      if (muted) return null
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return null
        ctx = new AC()
      }
      if (ctx.state === 'suspended') ctx.resume().catch(function () {})
      return ctx
    }
    function tone(freq, offset, dur, peak, type, endFreq) {
      var c = ensure()
      if (!c) return
      var now = c.currentTime + (offset || 0)
      var osc = c.createOscillator(), gain = c.createGain()
      osc.type = type || 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)
      osc.connect(gain); gain.connect(c.destination)
      osc.start(now); osc.stop(now + dur + 0.02)
    }
    return {
      isMuted: function () { return muted },
      toggleMute: function () { muted = !muted; try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0') } catch (e) {} return muted },
      slash: function (c) { var f = [329.6, 392.0, 493.9][c % 3]; tone(f, 0, 0.14, 0.055, 'triangle', f * 1.25) },
      shoot: function (c) { var f = [587.3, 659.3, 784.0][c % 3]; tone(f, 0, 0.11, 0.04, 'sine', f * 0.72) },
      chord: function () { tone(293.7, 0, 0.22, 0.048, 'triangle'); tone(440.0, 0.015, 0.22, 0.042, 'sine'); tone(587.3, 0.03, 0.24, 0.038, 'sine') },
      ultReady: function () { tone(659.25, 0, 0.18, 0.06, 'sine'); tone(880.0, 0.06, 0.22, 0.065, 'triangle'); tone(1318.5, 0.12, 0.38, 0.06, 'sine') },
      ult: function () { [392, 493.9, 587.3, 784, 987.8].forEach(function (n, i) { tone(n, i * 0.045, 0.48, 0.06, 'triangle') }) },
      dash: function () { tone(440, 0, 0.12, 0.038, 'sine', 190) },
      hit: function () { tone(165, 0, 0.08, 0.065, 'sawtooth', 82) },
      crit: function () { tone(740, 0, 0.13, 0.05, 'triangle', 1046) },
      deflect: function () { tone(880, 0, 0.2, 0.065, 'sine', 1318) },
      hurt: function () { tone(145, 0, 0.22, 0.085, 'sawtooth', 68) },
      heal: function () { tone(523.3, 0, 0.16, 0.05, 'sine'); tone(659.3, 0.06, 0.2, 0.05, 'sine') },
      portal: function () { [440, 554.4, 659.3, 880].forEach(function (n, i) { tone(n, i * 0.065, 0.45, 0.045, 'sine') }) },
      boon: function () { [523.3, 659.3, 784.0].forEach(function (n, i) { tone(n, i * 0.05, 0.35, 0.045, 'triangle') }) }
    }
  }

  /* ---- 主应用 ---- */
  function initApp() {
    var canvas = document.getElementById('game-canvas')
    if (!canvas) return
    var ctx = canvas.getContext('2d')

    var elHudAvatar = document.getElementById('aq-hud-avatar')
    var elHpFill = document.getElementById('aq-hp-fill')
    var elHpLag = document.getElementById('aq-hp-lag')
    var elShieldFill = document.getElementById('aq-shield-fill')
    var elHpText = document.getElementById('aq-hp-text')
    var elCharTag = document.getElementById('aq-char-tag')
    var elRelicGrid = document.getElementById('aq-relic-grid')
    var elUltOrb = document.getElementById('aq-ult-orb')
    var elUltRing = document.getElementById('aq-ult-ring')
    var elUltPct = document.getElementById('aq-ult-pct')
    var elUltLabel = document.getElementById('aq-ult-label')
    var elModeTag = document.getElementById('aq-mode-tag')
    var elStageNum = document.getElementById('aq-stage-num')
    var elStageName = document.getElementById('aq-stage-name')
    var elBoonCount = document.getElementById('aq-boon-count')
    var elScore = document.getElementById('aq-score')
    var elBanner = document.getElementById('aq-banner')
    var elBossBar = document.getElementById('aq-boss-bar')
    var elBossName = document.getElementById('aq-boss-name')
    var elBossHpText = document.getElementById('aq-boss-hp-text')
    var elBossFill = document.getElementById('aq-boss-fill')

    var elStartOverlay = document.getElementById('aq-start-overlay')
    var elStartBtn = document.getElementById('aq-start-btn')
    var elResumeBtn = document.getElementById('aq-resume-btn')
    var elBoonOverlay = document.getElementById('aq-boon-overlay')
    var elBoonTitle = document.getElementById('aq-boon-title')
    var elBoonGrid = document.getElementById('aq-boon-grid')
    var elMileOverlay = document.getElementById('aq-milestone-overlay')
    var elMileScore = document.getElementById('aq-mile-score')
    var elMileBoons = document.getElementById('aq-mile-boons')
    var elContinueHardBtn = document.getElementById('aq-continue-hard-btn')
    var elMileRankBtn = document.getElementById('aq-mile-rank-btn')
    var elEndOverlay = document.getElementById('aq-end-overlay')
    var elEndBadge = document.getElementById('aq-end-badge')
    var elEndTitle = document.getElementById('aq-end-title')
    var elEndDesc = document.getElementById('aq-end-desc')
    var elEndScore = document.getElementById('aq-end-score')
    var elEndBest = document.getElementById('aq-end-best')
    var elAgainBtn = document.getElementById('aq-again-btn')
    var elOpenRankBtn = document.getElementById('aq-open-rank-btn')
    var elEndMygoBox = document.getElementById('aq-end-mygo-box')
    var elBuildBtn = document.getElementById('aq-build-btn')
    var elBuildModal = document.getElementById('aq-build-modal')
    var elBuildSummary = document.getElementById('aq-build-summary')
    var elBuildGear = document.getElementById('aq-build-gear')
    var elBuildList = document.getElementById('aq-build-list')
    var elRankBtn = document.getElementById('aq-rank-btn')
    var elMuteBtn = document.getElementById('aq-mute-btn')
    var elRestartBtn = document.getElementById('aq-restart-btn')
    var elRankModal = document.getElementById('aq-rank-modal')
    var elRankForm = document.getElementById('aq-rank-form')
    var elNameInput = document.getElementById('aq-name-input')
    var elSubmitBtn = document.getElementById('aq-submit-btn')
    var elRankMsg = document.getElementById('aq-rank-msg')
    var elRankList = document.getElementById('aq-rank-list')
    var elRankPrev = document.getElementById('aq-rank-prev')
    var elRankNext = document.getElementById('aq-rank-next')
    var elRankPage = document.getElementById('aq-rank-page')
    var elJoyBase = document.getElementById('aq-joy-base')
    var elJoyKnob = document.getElementById('aq-joy-knob')
    var elTouchAtk = document.getElementById('aq-touch-atk')
    var elTouchDash = document.getElementById('aq-touch-dash')
    var elTouchUlt = document.getElementById('aq-touch-ult')

    var audio = createAudio()
    var bestScore = 0, mygoUnlocked = false
    try {
      bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0
      mygoUnlocked = localStorage.getItem(UNLOCK_KEY) === '1'
    } catch (e) {}

    var selectedCharId = 'anon'
    var viewW = 1, viewH = 1, dpr = 1, scale = 1, offX = 0, offY = 0
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      viewW = window.innerWidth; viewH = window.innerHeight
      canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr)
      var padX = viewW < 640 ? 10 : 32, padY = viewH < 640 ? 64 : 84
      scale = Math.min((viewW - padX * 2) / ARENA_W, (viewH - padY * 2) / ARENA_H)
      offX = (viewW - ARENA_W * scale) * 0.5; offY = (viewH - ARENA_H * scale) * 0.5 - 6
    }
    function toArena(cx, cy) { return { x: (cx - offX) / scale, y: (cy - offY) / scale } }

    /* 五幕场景配置（每 5 关切换一次全新场景，第 21 关起进入星海彼岸） */
    var SCENES = [
      { id: 'courtyard', act: '第一幕', name: '月夜星庭' },
      { id: 'cathedral', act: '第二幕', name: '玫瑰彩窗教堂' },
      { id: 'rooftop', act: '第三幕', name: '樱雨天台' },
      { id: 'opera', act: '第四幕', name: '深渊剧场' },
      { id: 'astral', act: '终幕无尽', name: '星海彼岸' }
    ]

    function getScene(num) {
      if (num > 20) return SCENES[4]
      return SCENES[Math.min(3, Math.floor((num - 1) / 5))]
    }

    var fireflies = []
    for (var fi = 0; fi < 40; fi++) {
      fireflies.push({ x: Math.random() * ARENA_W, y: Math.random() * ARENA_H, r: 1.2 + Math.random() * 2.0, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 1.2, drift: (Math.random() - 0.5) * 18 })
    }
    var rainRipples = []
    for (var rr = 0; rr < 14; rr++) {
      rainRipples.push({ x: WALL_T + Math.random() * (ARENA_W - WALL_T * 2), y: WALL_T + Math.random() * (ARENA_H - WALL_T * 2), phase: Math.random() * 2.2 })
    }
    var astralStars = []
    for (var as = 0; as < 26; as++) {
      astralStars.push({ x: WALL_T + 20 + Math.random() * (ARENA_W - WALL_T * 2 - 40), y: WALL_T + 20 + Math.random() * (ARENA_H - WALL_T * 2 - 40), r: 1 + Math.random() * 1.8, p: Math.random() * Math.PI * 2 })
    }

    /* 核心状态 */
    var state = 'title', stageNum = 1, waveIdx = 0, currentWaves = []
    var hazardLevel = 0, hazardTimer = 2.5, score = 0, elapsed = 0
    var hitstop = 0, shake = 0, slowmoTimer = 0, stageDamaged = false
    var portalOpen = false, portalPulse = 0, toastTimer = 0, toastText = ''
    var draftChoices = [], ultWasReady = false

    var player = null
    var boons = {}
    var relics = [] // [{ id, lv }] 最多 6 格
    var bandaidUsed = false
    var atkCount = 0
    var ampTimer = 0
    var ticketTimer = 3.5
    var ribbonShieldTimer = 0
    var kills = 0

    var pillars = [], enemies = [], projectiles = [], slashes = [], blasts = []
    var bolts = [], decals = [], delayedEchoes = [], hazards = [], decoys = []
    var minions = [], pickups = [], particles = [], sparks = [], floatTexts = [], ghosts = []

    var keys = {}
    var mouseArena = { x: ARENA_W * 0.5, y: ARENA_H * 0.5, active: false }
    var joyVec = { x: 0, y: 0 }

    function boonStack(id) { return boons[id] || 0 }
    function relicLv(id) {
      for (var i = 0; i < relics.length; i++) if (relics[i].id === id) return relics[i].lv || 1
      return 0
    }
    function totalBuildCount() {
      var n = 0
      relics.forEach(function (r) { n += (r.lv || 1) })
      Object.keys(boons).forEach(function (k) { n += boons[k] })
      return n
    }

    /* 隐藏流派计数（纯内部运算，不在界面提前提示，由玩家组合后在实战中自行体验触发！） */
    function getHiddenArchetypes() {
      var c = { parry: 0, summon: 0, storm: 0, aegis: 0, frost: 0 }
      for (var i = 0; i < relics.length; i++) {
        var r = findRelic(relics[i].id)
        if (r && c[r._arch] !== undefined) c[r._arch]++
      }
      return {
        parry: c.parry >= 2,
        summon: c.summon >= 2,
        storm: c.storm >= 2,
        aegis: c.aegis >= 2,
        frost: c.frost >= 2
      }
    }

    function getStats() {
      var ch = CHARS[player.charId]
      var hidden = getHiddenArchetypes()
      var overdrive = player.overdriveTimer > 0 ? 0.45 : 0
      var keysLv = relicLv('sakiko_keys')
      var parfaitLv = relicLv('matcha_parfait')
      var espLv = relicLv('esp_anon')
      var arcLv = relicLv('arc_pedal')
      var scoreLv = relicLv('haruhikage_score')
      var sticksLv = relicLv('taki_sticks')
      var ribbonLv = relicLv('sakiko_ribbon')
      var cucLv = relicLv('cucumber_charm')
      var bassLv = relicLv('soyo_bass')

      var dmgMul = 1 + boonStack('might') * 0.22 + boonStack('vamp') * 0.15 +
        (keysLv ? 0.24 + (keysLv - 1) * 0.14 : 0) +
        (ribbonLv && player.shield > 0 ? 0.2 + (ribbonLv - 1) * 0.1 : 0)
      var atkSpdMul = 1 + boonStack('haste') * 0.18 + overdrive +
        (parfaitLv ? 0.12 + (parfaitLv - 1) * 0.08 : 0) +
        (sticksLv ? 0.22 + (sticksLv - 1) * 0.12 : 0)
      var speedMul = 1 + boonStack('agility') * 0.13 + (parfaitLv ? 0.15 : 0)
      var dashCdMul = Math.pow(0.85, boonStack('agility')) * (cucLv ? Math.pow(0.78, cucLv) : 1)
      var reachMul = 1 + boonStack('reach') * 0.20
      var critRate = Math.min(0.9, ch.crit + boonStack('crit') * 0.16 +
        (espLv ? 0.14 + (espLv - 1) * 0.06 : 0) + (bassLv ? 0.1 + (bassLv - 1) * 0.05 : 0))
      var critDmg = 1.65 + boonStack('crit') * 0.35
      var chargeMul = 1 + boonStack('charge') * 0.35 + (arcLv ? 0.2 : 0) + (sticksLv ? 0.28 : 0)
      var ultDmgMul = 1 + boonStack('overdrive') * 0.5 + (scoreLv ? 0.35 + (scoreLv - 1) * 0.2 : 0)
      return {
        dmgMul: dmgMul, atkSpdMul: atkSpdMul, speed: ch.speed * speedMul,
        dashCdMul: dashCdMul, reachMul: reachMul, critRate: critRate,
        critDmg: critDmg, chargeMul: chargeMul, ultDmgMul: ultDmgMul, hidden: hidden
      }
    }

    function applyCharTheme(charId) {
      var ch = CHARS[charId] || CHARS.anon
      document.documentElement.style.setProperty('--aq-accent', ch.accent)
      document.documentElement.style.setProperty('--aq-accent-rgb', ch.rgb)
      if (elHudAvatar) elHudAvatar.src = ch.avatar
      if (elUltLabel) elUltLabel.textContent = ch.ultName
      if (elCharTag) elCharTag.textContent = ch.name + ' / ' + ch.title
    }

    /* 渲染右上角邦邦风 6 格遗器栏 */
    function renderRelicGrid() {
      if (!elRelicGrid) return
      elRelicGrid.innerHTML = ''
      for (var i = 0; i < MAX_RELIC_SLOTS; i++) {
        var entry = relics[i]
        var cell = document.createElement('button')
        cell.type = 'button'
        if (!entry) {
          cell.className = 'aq-relic-cell is-empty'
          cell.textContent = '+'
          cell.title = '空遗器槽'
        } else {
          var r = findRelic(entry.id)
          if (!r) continue
          cell.className = 'aq-relic-cell rarity-' + r.rarity
          var lvTag = entry.lv > 1 ? ('<span class="aq-relic-lv">+' + (entry.lv - 1) + '</span>') : ''
          cell.innerHTML =
            '<span class="aq-relic-ico">' + getPixelIcon(r.id) + '</span>' + lvTag +
            '<div class="aq-relic-tip"><strong>' + r.name + (entry.lv > 1 ? (' +' + (entry.lv - 1)) : '') + '</strong><span>' + r.desc + '</span></div>'
        }
        cell.addEventListener('click', openBuildModal)
        elRelicGrid.appendChild(cell)
      }
    }

    function renderVitals() {
      if (!player) return
      var hpPct = clamp((player.hp / Math.max(1, player.maxHp)) * 100, 0, 100)
      var shPct = clamp((player.shield / Math.max(1, player.maxHp)) * 100, 0, 100)
      if (elHpFill) elHpFill.style.width = hpPct.toFixed(1) + '%'
      if (elHpLag) elHpLag.style.width = hpPct.toFixed(1) + '%'
      if (elShieldFill) elShieldFill.style.width = shPct.toFixed(1) + '%'
      if (elHpText) {
        elHpText.textContent = Math.max(0, Math.ceil(player.hp)) + ' / ' + player.maxHp + (player.shield > 0 ? (' +' + Math.ceil(player.shield)) : '')
      }
      var pct = Math.min(100, Math.floor(player.energy))
      var ready = pct >= 100
      if (elUltRing) elUltRing.style.strokeDashoffset = String(ULT_CIRC * (1 - pct / 100))
      if (elUltPct) elUltPct.textContent = ready ? '就绪!' : (pct + '%')
      if (elUltOrb) elUltOrb.classList.toggle('is-ready', ready)
      if (ready && !ultWasReady && state === 'playing') {
        audio.ultReady()
        floatTexts.push({ x: player.x, y: player.y - 34, text: '[Q] ' + CHARS[player.charId].ultName + ' 就绪!', color: '#ffe89c', life: 1.6, maxLife: 1.6 })
        addDecal(player.x, player.y, 44, '#f8e2a8', 0.9)
      }
      ultWasReady = ready
      elBoonCount.textContent = String(totalBuildCount())
      renderRelicGrid()
    }

    function gainEnergy(amount) {
      if (!player) return
      player.energy = Math.min(100, player.energy + amount * 0.35 * getStats().chargeMul)
      renderVitals()
    }

    function scoreMult() { return stageNum > 20 ? 2.2 : stageNum > 10 ? 1.6 : 1 }
    function addScore(pts, x, y, label) {
      var realPts = Math.round(pts * scoreMult())
      score += realPts
      elScore.textContent = String(score)
      if (score > bestScore) { bestScore = score; try { localStorage.setItem(BEST_KEY, String(bestScore)) } catch (e) {} }
      if (typeof x === 'number') floatTexts.push({ x: x, y: y - 10, text: label || ('+' + realPts), color: '#f8e2a8', life: 0.85, maxLife: 0.85 })
    }

    function addDecal(x, y, r, color, life, rune) {
      decals.push({ x: x, y: y, r: r, color: color, life: life || 1.8, maxLife: life || 1.8, rune: !!rune, rot: Math.random() * Math.PI })
      if (decals.length > 26) decals.shift()
    }

    function spawnSparks(x, y, color, count, baseAng) {
      for (var i = 0; i < count; i++) {
        var ang = typeof baseAng === 'number' ? (baseAng + (Math.random() - 0.5) * 1.6) : (Math.random() * Math.PI * 2)
        var spd = 160 + Math.random() * 260
        sparks.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color: color, life: 0.16 + Math.random() * 0.18, maxLife: 0.34 })
      }
    }

    function spawnParticles(x, y, color, count, speedMul) {
      var mul = speedMul || 1
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2, spd = (45 + Math.random() * 145) * mul
        particles.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 2 + Math.random() * 2.6, color: color, life: 0.3 + Math.random() * 0.32, maxLife: 0.62, note: Math.random() > 0.78 ? (Math.random() > 0.5 ? '♪' : '★') : null })
      }
    }

    function saveCheckpoint(nextStage) {
      if (!player) return
      var payload = {
        charId: player.charId, stageNum: nextStage, score: score,
        hp: player.hp, maxHp: player.maxHp, shield: player.shield,
        energy: player.energy, boons: boons, relics: relics, bandaidUsed: bandaidUsed
      }
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(payload)) } catch (e) {}
      refreshResumeButton()
    }
    function clearCheckpoint() { try { localStorage.removeItem(SAVE_KEY) } catch (e) {} refreshResumeButton() }
    function loadCheckpointData() {
      try {
        var raw = localStorage.getItem(SAVE_KEY)
        if (!raw) return null
        var d = JSON.parse(raw)
        if (!d || !CHARS[d.charId] || typeof d.stageNum !== 'number') return null
        return d
      } catch (e) { return null }
    }
    function refreshResumeButton() {
      var ck = loadCheckpointData()
      if (!ck || ck.stageNum < 11) { elResumeBtn.hidden = true; return }
      var label = ck.stageNum > 20 ? ('无尽第 ' + (ck.stageNum - 20) + ' 波') : ('困难第 ' + ck.stageNum + ' 关')
      elResumeBtn.textContent = '继续进度：' + CHARS[ck.charId].name + ' / ' + label
      elResumeBtn.hidden = false
    }

    function makeEnemy(def, hpScale, spdScale, isHard) {
      var hs = hpScale || 1, ss = spdScale || 1
      if (def.type === 'slime') return { type: 'slime', x: def.x, y: def.y, vx: 0, vy: 0, r: 16, hp: Math.round(52 * hs), maxHp: Math.round(52 * hs), speed: 98 * ss, score: 50, aiTimer: 0.4 + Math.random() * 0.6, state: 'idle', flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'mini') return { type: 'mini', x: def.x, y: def.y, vx: 0, vy: 0, r: 11, hp: Math.round(28 * hs), maxHp: Math.round(28 * hs), speed: 132 * ss, score: 30, aiTimer: 0.3, state: 'idle', flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'wisp') return { type: 'wisp', x: def.x, y: def.y, vx: 0, vy: 0, r: 16, hp: Math.round(48 * hs), maxHp: Math.round(48 * hs), speed: 80 * ss, score: 75, aiTimer: 0.9 + Math.random() * 0.7, state: 'float', flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'stalker') return { type: 'stalker', x: def.x, y: def.y, vx: 0, vy: 0, r: 17, hp: Math.round(72 * hs), maxHp: Math.round(72 * hs), speed: 112 * ss, score: 95, aiTimer: 0.9 + Math.random() * 0.6, state: 'chase', aimAng: 0, dashTimer: 0, flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'splitter') return { type: 'splitter', x: def.x, y: def.y, vx: 0, vy: 0, r: 20, hp: Math.round(92 * hs), maxHp: Math.round(92 * hs), speed: 78 * ss, score: 110, aiTimer: 1.2 + Math.random() * 0.6, state: 'float', flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'turret') return { type: 'turret', x: def.x, y: def.y, vx: 0, vy: 0, r: 21, hp: Math.round(115 * hs), maxHp: Math.round(115 * hs), speed: 0, score: 130, aiTimer: 1.1 + Math.random() * 0.5, rot: Math.random() * Math.PI, state: 'turret', flash: 0, slowTimer: 0, shockTimer: 0 }
      if (def.type === 'midboss') return { type: 'midboss', name: isHard ? '深渊失谐双子' : '守门者 失谐之影', x: def.x, y: def.y, vx: 0, vy: 0, r: 30, hp: Math.round(320 * hs), maxHp: Math.round(320 * hs), speed: 102 * ss, score: 450, aiTimer: 1.0, state: 'chase', aimAng: 0, dashTimer: 0, pattern: 0, flash: 0, slowTimer: 0, shockTimer: 0 }
      return { type: 'boss', name: isHard ? '深渊终章 狂想星魔' : '终幕 夜湖星魔', x: def.x, y: def.y, vx: 0, vy: 0, r: 36, hp: Math.round(540 * hs), maxHp: Math.round(540 * hs), speed: 106 * ss, score: 920, aiTimer: 0.95, state: 'chase', aimAng: 0, dashTimer: 0, pattern: 0, phase2: false, flash: 0, slowTimer: 0, shockTimer: 0 }
    }

    function buildEndlessStage(waveNum) {
      var list = [], count = Math.min(14, 5 + Math.floor(waveNum * 1.25)), pool = ['slime', 'wisp', 'stalker', 'splitter', 'turret']
      if (waveNum % 3 === 0) list.push({ type: waveNum % 6 === 0 ? 'boss' : 'midboss', x: 480, y: 175 })
      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count
        list.push({ type: pool[(i + waveNum) % pool.length], x: clamp(480 + Math.cos(ang) * 300, 120, ARENA_W - 120), y: clamp(250 + Math.sin(ang) * 140, 100, 390) })
      }
      return { name: '无尽星海 第 ' + waveNum + ' 波', banner: '无尽星海！每 2 波赐予遗器/祝福并回复生命', pillars: [{ x: 250, y: 256, w: 48, h: 48 }, { x: 662, y: 256, w: 48, h: 48 }], hazards: Math.min(4, 1 + Math.floor(waveNum / 2)), waves: [list] }
    }

    function spawnCurrentWave() {
      var rawWave = currentWaves[waveIdx] || []
      var isHard = stageNum > 10
      var hpScale = stageNum <= 10 ? (1 + (stageNum - 1) * 0.08) : stageNum <= 20 ? (1.72 + (stageNum - 11) * 0.14) : (2.8 + (stageNum - 20) * 0.24)
      var spdScale = stageNum <= 10 ? 1 : (stageNum <= 20 ? 1.15 : 1.22)
      enemies = rawWave.map(function (d) { return makeEnemy(d, hpScale, spdScale, isHard) })
      if (stageNum === 15 && waveIdx === 0) {
        enemies.push(makeEnemy({ type: 'midboss', x: 300, y: 185 }, hpScale * 0.82, spdScale, true))
        enemies[0].x = 660
      }
      if (stageNum >= 11 && stageNum <= 20 && stageNum !== 15 && stageNum !== 20) {
        enemies.push(makeEnemy({ type: stageNum % 2 === 0 ? 'splitter' : 'stalker', x: 480, y: 130 }, hpScale, spdScale, true))
      }
      updateBossBar()
    }

    function loadStage(num) {
      stageNum = num
      var isEndless = stageNum > 20, isHard = stageNum > 10 && stageNum <= 20
      var tpl = isEndless ? buildEndlessStage(stageNum - 20) : STAGE_TEMPLATES[(stageNum - 1) % 10]
      pillars = tpl.pillars.slice(); currentWaves = tpl.waves; waveIdx = 0
      hazardLevel = tpl.hazards + (isHard ? 1 : 0); hazardTimer = 2.4
      projectiles = []; slashes = []; blasts = []; bolts = []; decals = []; delayedEchoes = []
      hazards = []; decoys = []; minions = []; pickups = []; particles = []; sparks = []; floatTexts = []; ghosts = []
      portalOpen = false; portalPulse = 0; stageDamaged = false; slowmoTimer = 0
      player.x = ARENA_W * 0.5; player.y = ARENA_H - 96; player.vx = 0; player.vy = 0; player.dashTime = 0

      var shieldCap = (CHARS[player.charId].shield || 0) + boonStack('aegis') * 25 + relicLv('sakiko_ribbon') * 40
      if (boonStack('aegis') > 0 && player.shield < shieldCap) player.shield = Math.min(shieldCap, player.shield + boonStack('aegis') * 25)
      if (relicLv('matcha_parfait') > 0 && stageNum > 1 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + 20)
      renderVitals()

      var sc = getScene(stageNum)
      elModeTag.textContent = isEndless ? '无尽' : (isHard ? '困难' : '普通')
      elModeTag.className = 'aq-mode-tag' + (isEndless ? ' is-endless' : isHard ? ' is-hard' : '')
      elStageNum.textContent = isEndless ? ('第 ' + (stageNum - 20) + ' 波') : (stageNum + ' / ' + (isHard ? '20' : '10'))
      elStageName.textContent = sc.name + ' / ' + tpl.name
      elBanner.textContent = tpl.banner
      toastText = (stageNum % 5 === 1 || stageNum === 21)
        ? (sc.act + '  ' + sc.name)
        : (isEndless ? tpl.name : ((isHard ? '困难第 ' : '第 ') + stageNum + ' 关  ' + tpl.name))
      toastTimer = (stageNum % 5 === 1 || stageNum === 21) ? 2.3 : 1.85
      spawnCurrentWave()
      if (stageNum >= 11) saveCheckpoint(stageNum)
    }

    function initPlayer(charId) {
      var ch = CHARS[charId] || CHARS.anon
      applyCharTheme(ch.id)
      ultWasReady = false
      player = {
        charId: ch.id, x: ARENA_W * 0.5, y: ARENA_H - 96, vx: 0, vy: 0, r: 15,
        hp: ch.hp, maxHp: ch.hp, shield: ch.shield, energy: 12,
        aim: -Math.PI * 0.5, walkPhase: 0, facing: 1,
        invuln: 0, hurtTimer: 0, dashTime: 0, dashCd: 0, dashDx: 0, dashDy: 0,
        atkCd: 0, atkAnim: 0, combo: 0, comboReset: 0, overdriveTimer: 0
      }
    }

    function startNewRun(charId) {
      selectedCharId = charId || selectedCharId
      score = 0; kills = 0; atkCount = 0; boons = {}; relics = []; bandaidUsed = false
      elScore.textContent = '0'
      initPlayer(selectedCharId)
      renderVitals()
      state = 'playing'
      elStartOverlay.hidden = true; elEndOverlay.hidden = true; elMileOverlay.hidden = true; elBoonOverlay.hidden = true
      loadStage(1)
    }

    function resumeSavedRun() {
      var ck = loadCheckpointData()
      if (!ck) return
      selectedCharId = ck.charId
      score = ck.score || 0; kills = 0; atkCount = 0
      boons = ck.boons || {}; relics = Array.isArray(ck.relics) ? ck.relics : []; bandaidUsed = !!ck.bandaidUsed
      elScore.textContent = String(score)
      initPlayer(ck.charId)
      player.maxHp = ck.maxHp || player.maxHp
      player.hp = Math.max(1, ck.hp || player.maxHp)
      player.shield = ck.shield || 0
      player.energy = ck.energy || 0
      ultWasReady = player.energy >= 100
      renderVitals()
      state = 'playing'
      elStartOverlay.hidden = true; elEndOverlay.hidden = true; elMileOverlay.hidden = true
      loadStage(ck.stageNum)
    }

    function updateBossBar() {
      var boss = null, totalHp = 0, totalMax = 0, count = 0
      for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].type === 'boss' || enemies[i].type === 'midboss') {
          if (!boss) boss = enemies[i]
          totalHp += Math.max(0, enemies[i].hp); totalMax += enemies[i].maxHp; count++
        }
      }
      if (!boss) { elBossBar.hidden = true; return }
      elBossBar.hidden = false
      elBossName.textContent = count > 1 ? (boss.name + ' x' + count) : boss.name
      var pct = Math.max(0, Math.round((totalHp / totalMax) * 100))
      elBossHpText.textContent = pct + '%'
      elBossFill.style.width = pct + '%'
    }

    function resolveWorldCollision(ent) {
      ent.x = clamp(ent.x, WALL_T + ent.r, ARENA_W - WALL_T - ent.r)
      ent.y = clamp(ent.y, WALL_T + ent.r, ARENA_H - WALL_T - ent.r)
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i], cx = clamp(ent.x, p.x, p.x + p.w), cy = clamp(ent.y, p.y, p.y + p.h)
        var dx = ent.x - cx, dy = ent.y - cy, d2 = dx * dx + dy * dy
        if (d2 < ent.r * ent.r) { var d = Math.sqrt(d2) || 0.001; ent.x += (dx / d) * (ent.r - d); ent.y += (dy / d) * (ent.r - d) }
      }
    }

    function pointHitsPillar(x, y, r) {
      if (x - r < WALL_T || x + r > ARENA_W - WALL_T || y - r < WALL_T || y + r > ARENA_H - WALL_T) return true
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i], cx = clamp(x, p.x, p.x + p.w), cy = clamp(y, p.y, p.y + p.h)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true
      }
      return false
    }

    function addBolt(x1, y1, x2, y2, color, width) {
      bolts.push({ pts: makeLightningPoints(x1, y1, x2, y2, 7, 26), color: color || '#8ee4ff', width: width || 3.5, life: 0.22, maxLife: 0.22 })
      /* 隐藏雷鸣流派联动：每次雷电触发额外充能 */
      if (getHiddenArchetypes().storm) gainEnergy(5)
    }

    /* ---- 弹反、伤害与隐藏流派实战联动 ---- */
    function triggerDeflectBonus(x, y) {
      var pickLv = relicLv('pick_star')
      gainEnergy(10 + pickLv * 12)
      /* 隐藏弹反流派联动：弹反直接重置闪避冷却 */
      if (getHiddenArchetypes().parry && player) {
        player.dashCd = 0
      }
      if (pickLv > 0) {
        var count = 2 + pickLv * 2
        for (var i = 0; i < count; i++) {
          var a = (Math.PI * 2 * i) / count + elapsed
          projectiles.push({ fromPlayer: true, kind: 'star', x: x, y: y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 8, dmg: 24 * pickLv, life: 0.95, pierce: 0, color: '#ffe596', trail: [] })
        }
      }
    }

    function damageEnemy(e, idx, rawDmg, kx, ky, forceCrit, skipChain) {
      if (!enemies[idx] || enemies[idx] !== e) { idx = enemies.indexOf(e); if (idx === -1) return }
      var st = getStats()
      var isCrit = forceCrit || Math.random() < st.critRate
      var bonusMul = 1
      /* 低音共鸣弦：对减速目标增伤 +45% */
      var bassLv = relicLv('soyo_bass')
      if (bassLv > 0 && e.slowTimer > 0) bonusMul += 0.45 + (bassLv - 1) * 0.2
      /* 隐藏雷鸣流派：感电易伤 +25% */
      if (e.shockTimer > 0) bonusMul += 0.25

      var dmg = Math.round(rawDmg * st.dmgMul * bonusMul * (isCrit ? st.critDmg : 1))
      e.hp -= dmg
      e.flash = 0.11
      if (relicLv('mutsumi_guitar') > 0) e.slowTimer = Math.max(e.slowTimer, 2.0)

      var knockMul = (e.type === 'boss' || e.type === 'midboss' || e.type === 'turret') ? 0.14 : 1
      e.vx += (kx || 0) * knockMul; e.vy += (ky || 0) * knockMul
      if (isCrit) audio.crit()
      else audio.hit()
      gainEnergy(3.6)

      floatTexts.push({ x: e.x + (Math.random() - 0.5) * 16, y: e.y - e.r - 4, text: isCrit ? (dmg + '!') : String(dmg), color: isCrit ? '#ffe596' : '#fff0f6', life: 0.55, maxLife: 0.55 })
      spawnSparks(e.x, e.y, isCrit ? '#ffe596' : CHARS[player.charId].accent, isCrit ? 8 : 4, Math.atan2(ky || 0, kx || 1))

      if (isCrit && !skipChain && relicLv('esp_anon') > 0) {
        var espAng = Math.atan2(e.y - player.y, e.x - player.x)
        projectiles.push({ fromPlayer: true, kind: 'note', x: player.x + Math.cos(espAng) * 20, y: player.y + Math.sin(espAng) * 20, vx: Math.cos(espAng) * 540, vy: Math.sin(espAng) * 540, r: 10, dmg: 22 * relicLv('esp_anon'), life: 0.75, pierce: 2, color: '#ff9ec0', trail: [] })
      }

      var chainPower = boonStack('lightning') + relicLv('arc_pedal')
      if (!skipChain && chainPower > 0 && Math.random() < Math.min(0.84, 0.35 + (chainPower - 1) * 0.18)) {
        var jumped = 0
        for (var ci = enemies.length - 1; ci >= 0 && jumped < 2; ci--) {
          var other = enemies[ci]
          if (other === e || other.hp <= 0) continue
          if (hypot(other.x - e.x, other.y - e.y) < 220) {
            if (st.hidden.storm) other.shockTimer = 3.0
            addBolt(e.x, e.y, other.x, other.y, '#8ef0ff', 3.2)
            damageEnemy(other, ci, 16 * chainPower, 0, 0, false, true)
            jumped++
          }
        }
      }

      var curIdx = enemies.indexOf(e)
      if (curIdx !== -1 && e.hp <= 0) {
        var wasSlowed = e.slowTimer > 0
        var ex = e.x, ey = e.y, er = e.r, etype = e.type
        enemies.splice(curIdx, 1)
        kills++
        gainEnergy(etype === 'boss' ? 32 : 9)
        addScore(e.score, ex, ey)
        addDecal(ex, ey, er * 1.4, '#ff4d84', 2.2, false)
        spawnSparks(ex, ey, '#ffe596', etype === 'boss' ? 28 : 12)
        spawnParticles(ex, ey, '#c7b3ff', etype === 'boss' ? 36 : 12, 1.3)
        shake = Math.max(shake, etype === 'boss' ? 13 : 5)

        /* 隐藏寒弦流派联动：被减速的敌人阵亡时炸裂寒霜星环，重创并减速周围敌人！ */
        if (st.hidden.frost && wasSlowed) {
          blasts.push({ x: ex, y: ey, r: 96, color: '#74f0d8', life: 0.3, maxLife: 0.3, rune: true })
          addDecal(ex, ey, 62, '#74f0d8', 2.0, true)
          for (var fi = enemies.length - 1; fi >= 0; fi--) {
            if (hypot(enemies[fi].x - ex, enemies[fi].y - ey) <= 100 + enemies[fi].r) {
              enemies[fi].slowTimer = 2.6
              damageEnemy(enemies[fi], fi, 34, 0, 0, false, true)
            }
          }
        }

        if (etype === 'splitter') {
          var hs = stageNum > 10 ? 1.5 : 1
          enemies.push(makeEnemy({ type: 'mini', x: ex - 18, y: ey }, hs, 1.1, false))
          enemies.push(makeEnemy({ type: 'mini', x: ex + 18, y: ey }, hs, 1.1, false))
        }
        if (boonStack('vamp') > 0 && kills % 5 === 0 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + 12); renderVitals()
          floatTexts.push({ x: player.x, y: player.y - 22, text: '回响 +12 HP', color: '#86efb0', life: 0.9, maxLife: 0.9 })
        }
        if (etype === 'midboss' || (Math.random() < 0.2 && player.hp < player.maxHp)) pickups.push({ type: 'heart', x: ex, y: ey, life: 12 })
        else if (Math.random() < 0.26) pickups.push({ type: 'star', x: ex, y: ey, life: 10 })
        if (enemies.length === 0) onWaveCleared()
      }
      updateBossBar()
    }

    function damagePlayer(fromX, fromY, rawAmt) {
      if (!player || player.invuln > 0 || state !== 'playing') return
      var baseDmg = rawAmt || 14
      var dmg = Math.round(baseDmg * (stageNum > 20 ? 1.45 : stageNum > 10 ? 1.25 : 1))
      player.invuln = 0.85; player.hurtTimer = 0.34; stageDamaged = true; shake = Math.max(shake, 8); hitstop = 0.045
      var dx = player.x - fromX, dy = player.y - fromY, d = hypot(dx, dy) || 1
      player.vx = (dx / d) * 250; player.vy = (dy / d) * 250

      var hadShield = player.shield > 0
      if (hadShield) {
        var absorbed = Math.min(player.shield, dmg)
        player.shield -= absorbed
        dmg -= absorbed
        audio.deflect()
        blasts.push({ x: player.x, y: player.y, r: 62, color: '#8ec5ff', life: 0.24, maxLife: 0.24 })
        floatTexts.push({ x: player.x, y: player.y - 24, text: '-' + absorbed + ' 盾', color: '#8ec5ff', life: 0.85, maxLife: 0.85 })
        /* 破盾瞬间触发隐藏护盾流派反震清弹波 */
        if (player.shield <= 0 && getHiddenArchetypes().aegis) {
          blasts.push({ x: player.x, y: player.y, r: 155, color: '#9cd6ff', life: 0.34, maxLife: 0.34, rune: true })
          for (var sp = projectiles.length - 1; sp >= 0; sp--) {
            if (!projectiles[sp].fromPlayer && hypot(projectiles[sp].x - player.x, projectiles[sp].y - player.y) < 165) projectiles.splice(sp, 1)
          }
          for (var se = enemies.length - 1; se >= 0; se--) {
            if (hypot(enemies[se].x - player.x, enemies[se].y - player.y) < 165 + enemies[se].r) damageEnemy(enemies[se], se, 42, 0, 0, true, true)
          }
        }
        if (dmg <= 0) { renderVitals(); return }
      }

      player.hp -= dmg
      floatTexts.push({ x: player.x, y: player.y - 22, text: '-' + dmg, color: '#ff4d7d', life: 0.85, maxLife: 0.85 })
      if (player.hp <= 0 && relicLv('tomori_bandaid') > 0 && !bandaidUsed) {
        bandaidUsed = true; player.hp = Math.min(player.maxHp, 60); player.invuln = 2.0
        projectiles = projectiles.filter(function (p) { return p.fromPlayer })
        blasts.push({ x: player.x, y: player.y, r: 220, color: '#77bbdd', life: 0.45, maxLife: 0.45 })
        addDecal(player.x, player.y, 90, '#77bbdd', 2.4, true)
        audio.ult(); toastText = '灯的创可贴：不散之约发动！'; toastTimer = 1.9; renderVitals(); return
      }

      renderVitals(); audio.hurt(); spawnSparks(player.x, player.y, '#ff3565', 14)
      if (player.hp <= 0) showGameOver()
    }

    /* ---- 过波 / 过关 / 遗器与祝福三选一（绝不剧透流派） ---- */
    function onWaveCleared() {
      if (waveIdx + 1 < currentWaves.length) {
        waveIdx++; toastText = '增援波次抵达！'; toastTimer = 1.3; spawnCurrentWave(); return
      }
      if (!stageDamaged) addScore(180, player.x, player.y - 24, '无伤 +180')
      if (stageNum === 10) {
        mygoUnlocked = true; try { localStorage.setItem(UNLOCK_KEY, '1') } catch (e) {}
        saveCheckpoint(11); state = 'milestone'; elBossBar.hidden = true
        elMileScore.textContent = String(score); elMileBoons.textContent = String(totalBuildCount())
        elMileOverlay.hidden = false; audio.ult(); return
      }
      if (stageNum > 20) {
        if ((stageNum - 20) % 2 === 0) {
          if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 25); renderVitals() }
          openDraft(); return
        }
        openPortal(); return
      }
      if (stageNum === 20) { toastText = '深渊 20 关制霸！即将踏入无尽星海'; toastTimer = 2.4 }
      openDraft()
    }

    function openPortal() {
      portalOpen = true; audio.portal()
      elBanner.textContent = stageNum === 20 ? '深渊终幕已破！走入上方星门开启「无尽星海」' : '庭院已明！走入上方星门前往下一关'
      toastText = '星门已开启'; toastTimer = 1.45
    }

    function openDraft() {
      state = 'draft'; audio.boon(); draftChoices = []

      /* 每轮三选一稳定刷出 1 至 2 件遗器（6 格满后只刷已拥有遗器的升阶 + 祝福） */
      var relicSlotsToRoll = relics.length < MAX_RELIC_SLOTS ? (Math.random() < 0.45 ? 2 : 1) : 1
      var rPool = relics.length < MAX_RELIC_SLOTS
        ? RELICS.slice()
        : relics.map(function (item) { return findRelic(item.id) }).filter(Boolean)

      for (var ri = 0; ri < relicSlotsToRoll && rPool.length > 0; ri++) {
        var rIdx = Math.floor(Math.random() * rPool.length)
        draftChoices.push({ kind: 'relic', data: rPool.splice(rIdx, 1)[0] })
      }

      var bPool = BOONS.slice()
      while (draftChoices.length < 3 && bPool.length > 0) {
        var totalW = 0
        for (var j = 0; j < bPool.length; j++) totalW += bPool[j].rarity === 'common' ? 50 : bPool[j].rarity === 'rare' ? 34 : 18
        var roll = Math.random() * totalW, pi = 0
        for (var k = 0; k < bPool.length; k++) {
          roll -= bPool[k].rarity === 'common' ? 50 : bPool[k].rarity === 'rare' ? 34 : 18
          if (roll <= 0) { pi = k; break }
        }
        draftChoices.push({ kind: 'boon', data: bPool.splice(pi, 1)[0] })
      }

      elBoonTitle.textContent = stageNum === 20 ? '深渊制霸：赐予终极回响' : '庭院已明，挑选遗器或星音祝福'
      elBoonGrid.innerHTML = ''
      draftChoices.forEach(function (entry, idx) {
        var card = document.createElement('button')
        card.type = 'button'
        if (entry.kind === 'relic') {
          var r = entry.data
          var lv = relicLv(r.id)
          card.className = 'aq-boon-card is-gear rarity-' + r.rarity
          card.innerHTML =
            '<div class="aq-boon-top"><span class="aq-boon-rarity">遗器 / ' + RARITY_LABEL[r.rarity] + '</span><span class="aq-boon-key">按键 ' + (idx + 1) + '</span></div>' +
            '<div class="aq-boon-ico-box">' + getPixelIcon(r.id) + '</div>' +
            '<h3 class="aq-boon-name">' + r.name + '</h3>' +
            '<p class="aq-boon-desc">' + r.desc + '</p>' +
            '<span class="aq-boon-stack">' + (lv > 0 ? ('已装备，升阶至 +' + lv) : ('装入右上角遗器格（' + relics.length + ' / ' + MAX_RELIC_SLOTS + '）')) + '</span>'
        } else {
          var b = entry.data, cur = boonStack(b.id)
          card.className = 'aq-boon-card rarity-' + b.rarity
          card.innerHTML =
            '<div class="aq-boon-top"><span class="aq-boon-rarity">祝福 / ' + RARITY_LABEL[b.rarity] + '</span><span class="aq-boon-key">按键 ' + (idx + 1) + '</span></div>' +
            '<div class="aq-boon-ico-box">' + getPixelIcon(b.id) + '</div>' +
            '<h3 class="aq-boon-name">' + b.name + '</h3>' +
            '<p class="aq-boon-desc">' + b.desc + '</p>' +
            '<span class="aq-boon-stack">' + (cur > 0 ? ('已叠加 ' + cur + ' 层 -> ' + (cur + 1) + ' 层') : '新祝福') + '</span>'
        }
        card.addEventListener('click', function () { pickChoice(idx) })
        elBoonGrid.appendChild(card)
      })
      elBoonOverlay.hidden = false
    }

    function pickChoice(idx) {
      if (state !== 'draft' || !draftChoices[idx]) return
      var entry = draftChoices[idx]
      if (entry.kind === 'relic') {
        var r = entry.data
        var existing = relics.find(function (x) { return x.id === r.id })
        if (existing) existing.lv = (existing.lv || 1) + 1
        else if (relics.length < MAX_RELIC_SLOTS) {
          relics.push({ id: r.id, lv: 1 })
          if (r.id === 'tomori_bandaid') { player.maxHp += 25; player.hp = Math.min(player.maxHp, player.hp + 25) }
        }
      } else {
        var b = entry.data
        boons[b.id] = (boons[b.id] || 0) + 1
        if (b.id === 'vitality') { player.maxHp += 25; player.hp = Math.min(player.maxHp, player.hp + 25) }
        else if (b.id === 'aegis') player.shield = Math.min(120, player.shield + 25)
      }
      renderVitals()
      elBoonOverlay.hidden = true
      state = 'playing'
      if (stageNum >= 11) saveCheckpoint(stageNum + 1)
      openPortal()
    }

    function showGameOver() {
      state = 'gameover'; clearCheckpoint(); elBossBar.hidden = true
      var reached = stageNum > 20 ? ('无尽星海 第 ' + (stageNum - 20) + ' 波') : ((stageNum > 10 ? '困难第 ' : '普通第 ') + stageNum + ' 关')
      elEndBadge.textContent = stageNum > 20 ? '无尽星海落幕' : '演出中断'
      elEndTitle.textContent = CHARS[player.charId].name + ' 止步于 ' + reached
      elEndDesc.textContent = '本局装备 ' + relics.length + ' 件遗器、击败 ' + kills + ' 名暗影敌人。'
      elEndScore.textContent = String(score); elEndBest.textContent = String(bestScore)
      elEndMygoBox.hidden = !mygoUnlocked; elEndOverlay.hidden = false
    }

    /* ---- 战斗动作 ---- */
    function fireSplitNotes(ox, oy, baseAng) {
      var sp = boonStack('split')
      if (sp <= 0) return
      for (var i = 0; i < sp * 2; i++) {
        var off = (i % 2 === 0 ? 1 : -1) * (0.24 + Math.floor(i / 2) * 0.14)
        projectiles.push({ fromPlayer: true, kind: 'note', x: ox, y: oy, vx: Math.cos(baseAng + off) * 440, vy: Math.sin(baseAng + off) * 440, r: 7, dmg: 15, life: 0.72, pierce: relicLv('mutsumi_guitar') > 0 ? 1 : 0, color: CHARS[player.charId].accent, trail: [] })
      }
    }

    function triggerAttack() {
      if (state !== 'playing' || !player || player.atkCd > 0) return
      var st = getStats()
      var combo = player.combo % 3
      player.combo = combo + 1; player.comboReset = 0.75; player.atkAnim = 0.2; atkCount++
      var dbl = boonStack('doublecast') > 0 && Math.random() < Math.min(0.65, boonStack('doublecast') * 0.35)
      var extraPierce = relicLv('mutsumi_guitar') > 0 ? 1 : 0

      if (relicLv('sakiko_keys') > 0 && atkCount % 4 === 0 && enemies.length > 0) {
        var te = enemies[Math.floor(Math.random() * enemies.length)]
        if (st.hidden.storm) te.shockTimer = 3.0
        addBolt(te.x, 0, te.x, te.y, '#9cd2ff', 4.5)
        blasts.push({ x: te.x, y: te.y, r: 72, color: '#9cd2ff', life: 0.28, maxLife: 0.28 })
        addDecal(te.x, te.y, 46, '#9cd2ff', 1.8, true)
        damageEnemy(te, enemies.indexOf(te), 34 * relicLv('sakiko_keys'), 0, 0, true)
      }

      if (player.charId === 'anon') {
        player.atkCd = (combo === 2 ? 0.32 : 0.21) / st.atkSpdMul
        audio.slash(combo)
        var reach = (combo === 2 ? 90 : 76) * st.reachMul, arcHalf = combo === 2 ? 1.55 : 1.25
        var dmg = (combo === 2 ? 35 : 23) * (dbl ? 1.85 : 1)
        slashes.push({ x: player.x, y: player.y, ang: player.aim, reach: reach, arcHalf: arcHalf, combo: combo, color: dbl ? '#ffe596' : '#f6a4be', life: 0.2, maxLife: 0.2 })
        if (combo === 2) {
          addDecal(player.x + Math.cos(player.aim) * 32, player.y + Math.sin(player.aim) * 32, 42, '#f6a4be', 1.2, false)
          projectiles.push({ fromPlayer: true, kind: 'note', x: player.x + Math.cos(player.aim) * 24, y: player.y + Math.sin(player.aim) * 24, vx: Math.cos(player.aim) * 480, vy: Math.sin(player.aim) * 480, r: 12, dmg: 28, life: 0.85, pierce: 1 + boonStack('reach') + extraPierce, color: '#ff9ec2', trail: [] })
        }
        fireSplitNotes(player.x, player.y, player.aim)
        if (relicLv('reverb_pedal') > 0) {
          delayedEchoes.push({ x: player.x + Math.cos(player.aim) * 50, y: player.y + Math.sin(player.aim) * 50, r: 68 * st.reachMul, dmg: dmg * (0.55 + (relicLv('reverb_pedal') - 1) * 0.2), color: '#f6a4be', timer: 0.24, forceCrit: st.hidden.parry })
        }
        for (var i = enemies.length - 1; i >= 0; i--) {
          var e = enemies[i], dx = e.x - player.x, dy = e.y - player.y, dist = hypot(dx, dy)
          if (dist <= reach + e.r && (Math.abs(angleDiff(player.aim, Math.atan2(dy, dx))) <= arcHalf || dist < 30)) {
            damageEnemy(e, i, dmg, Math.cos(Math.atan2(dy, dx)) * 210, Math.sin(Math.atan2(dy, dx)) * 210, dbl)
          }
        }
        for (var j = 0; j < projectiles.length; j++) {
          var pr = projectiles[j]
          if (pr.fromPlayer) continue
          var pd = hypot(pr.x - player.x, pr.y - player.y)
          if (pd <= reach + pr.r + 14 && Math.abs(angleDiff(player.aim, Math.atan2(pr.y - player.y, pr.x - player.x))) <= arcHalf + 0.38) {
            pr.fromPlayer = true; pr.kind = 'star'; pr.trail = []
            pr.vx = Math.cos(player.aim) * 540; pr.vy = Math.sin(player.aim) * 540
            pr.dmg = 46; pr.pierce = 1; pr.life = 1.6; pr.color = '#ffe596'
            audio.deflect(); hitstop = 0.038; shake = Math.max(shake, 5)
            addScore(60, pr.x, pr.y, '弹反 +60'); triggerDeflectBonus(pr.x, pr.y); spawnSparks(pr.x, pr.y, '#ffe596', 10, player.aim)
          }
        }
      } else if (player.charId === 'mutsumi') {
        player.atkCd = (combo === 2 ? 0.28 : 0.16) / st.atkSpdMul
        audio.shoot(combo)
        var shots = combo === 2 ? [-0.18, 0, 0.18] : [0], pierce = 1 + boonStack('reach') + extraPierce
        for (var s = 0; s < shots.length; s++) {
          var ang = player.aim + shots[s]
          projectiles.push({ fromPlayer: true, kind: 'arrow', x: player.x + Math.cos(ang) * 18, y: player.y + Math.sin(ang) * 18, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, r: 8, dmg: (combo === 2 ? 22 : 24) * (dbl ? 1.7 : 1), life: 0.95, pierce: pierce, forceCrit: dbl, color: '#74f0a8', trail: [] })
        }
        fireSplitNotes(player.x, player.y, player.aim)
        if (relicLv('reverb_pedal') > 0) {
          delayedEchoes.push({ x: player.x + Math.cos(player.aim) * 130, y: player.y + Math.sin(player.aim) * 130, r: 60, dmg: 22 * relicLv('reverb_pedal'), color: '#74f0a8', timer: 0.24, forceCrit: st.hidden.parry })
        }
        for (var mp = projectiles.length - 1; mp >= 0; mp--) {
          var mpr = projectiles[mp]
          if (!mpr.fromPlayer && hypot(mpr.x - player.x, mpr.y - player.y) < 48 * st.reachMul) {
            mpr.fromPlayer = true; mpr.kind = 'star'; mpr.trail = []
            mpr.vx = Math.cos(player.aim) * 520; mpr.vy = Math.sin(player.aim) * 520; mpr.dmg = 36; mpr.color = '#a8ffd0'
            audio.deflect(); triggerDeflectBonus(mpr.x, mpr.y)
          }
        }
      } else {
        player.atkCd = (combo === 2 ? 0.41 : 0.30) / st.atkSpdMul
        audio.chord()
        var targetX = mouseArena.active ? clamp(mouseArena.x, WALL_T + 20, ARENA_W - WALL_T - 20) : clamp(player.x + Math.cos(player.aim) * 155, WALL_T + 20, ARENA_W - WALL_T - 20)
        var targetY = mouseArena.active ? clamp(mouseArena.y, WALL_T + 20, ARENA_H - WALL_T - 20) : clamp(player.y + Math.sin(player.aim) * 155, WALL_T + 20, ARENA_H - WALL_T - 20)
        var dToT = hypot(targetX - player.x, targetY - player.y)
        if (dToT > 280) { targetX = player.x + ((targetX - player.x) / dToT) * 280; targetY = player.y + ((targetY - player.y) / dToT) * 280 }
        var rad = (combo === 2 ? 98 : 76) * st.reachMul, bDmg = (combo === 2 ? 46 : 31) * (dbl ? 1.8 : 1)
        blasts.push({ x: targetX, y: targetY, r: rad, color: combo === 2 ? '#ffe596' : '#8ec5ff', life: 0.3, maxLife: 0.3, rune: true })
        addBolt(targetX, Math.max(0, targetY - 190), targetX, targetY, combo === 2 ? '#ffe596' : '#9ed2ff', combo === 2 ? 4.6 : 3.4)
        addDecal(targetX, targetY, rad * 0.72, '#8ec5ff', 2.0, true)
        shake = Math.max(shake, combo === 2 ? 6.5 : 3.5); spawnSparks(targetX, targetY, '#9ed2ff', combo === 2 ? 12 : 7)
        fireSplitNotes(targetX, targetY, player.aim)
        if (relicLv('reverb_pedal') > 0) {
          delayedEchoes.push({ x: targetX, y: targetY, r: rad * 0.85, dmg: bDmg * (0.52 + (relicLv('reverb_pedal') - 1) * 0.18), color: '#8ec5ff', timer: 0.25, forceCrit: st.hidden.parry })
        }
        for (var si = enemies.length - 1; si >= 0; si--) {
          var se = enemies[si]
          if (hypot(se.x - targetX, se.y - targetY) <= rad + se.r) {
            var sa = Math.atan2(se.y - targetY, se.x - targetX)
            damageEnemy(se, si, bDmg, Math.cos(sa) * 190, Math.sin(sa) * 190, dbl)
          }
        }
        for (var sp = projectiles.length - 1; sp >= 0; sp--) {
          var spr = projectiles[sp]
          if (!spr.fromPlayer && hypot(spr.x - targetX, spr.y - targetY) <= rad + spr.r) {
            spawnSparks(spr.x, spr.y, '#8ec5ff', 6); addScore(35, spr.x, spr.y, '震碎 +35')
            triggerDeflectBonus(spr.x, spr.y); projectiles.splice(sp, 1)
          }
        }
      }
    }

    function triggerDash() {
      if (state !== 'playing' || !player || player.dashCd > 0 || player.dashTime > 0) return
      var st = getStats(), dx = 0, dy = 0
      if (keys.KeyW || keys.ArrowUp) dy -= 1
      if (keys.KeyS || keys.ArrowDown) dy += 1
      if (keys.KeyA || keys.ArrowLeft) dx -= 1
      if (keys.KeyD || keys.ArrowRight) dx += 1
      if (Math.abs(joyVec.x) > 0.1 || Math.abs(joyVec.y) > 0.1) { dx = joyVec.x; dy = joyVec.y }
      var len = hypot(dx, dy)
      if (len < 0.05) { dx = Math.cos(player.aim); dy = Math.sin(player.aim) }
      else { dx /= len; dy /= len }

      var startX = player.x, startY = player.y
      player.dashDx = dx; player.dashDy = dy; player.dashTime = 0.18
      player.dashCd = 0.62 * st.dashCdMul; player.invuln = Math.max(player.invuln, 0.3)
      audio.dash(); spawnSparks(startX, startY, CHARS[player.charId].accent, 8, Math.atan2(-dy, -dx))

      if (player.charId === 'mutsumi') decoys.push({ x: startX, y: startY, life: 0.65, maxLife: 0.65 })
      if (player.charId === 'sakiko') blasts.push({ x: startX, y: startY, r: 66, color: '#8ec5ff', life: 0.24, maxLife: 0.24, rune: true })

      /* 小黄瓜挂饰：闪避起点翡翠减速震波 */
      var cucLv = relicLv('cucumber_charm')
      if (cucLv > 0) {
        var cr = 90 + cucLv * 16
        blasts.push({ x: startX, y: startY, r: cr, color: '#74f0a8', life: 0.28, maxLife: 0.28, rune: true })
        for (var ce = enemies.length - 1; ce >= 0; ce--) {
          if (hypot(enemies[ce].x - startX, enemies[ce].y - startY) <= cr + enemies[ce].r) {
            enemies[ce].slowTimer = 2.6
            damageEnemy(enemies[ce], ce, 24 * cucLv, 0, 0)
          }
        }
      }

      var db = boonStack('dashbomb')
      if (db > 0) {
        var bRad = 88 + db * 18
        blasts.push({ x: startX, y: startY, r: bRad, color: '#ffe596', life: 0.26, maxLife: 0.26 })
        addDecal(startX, startY, bRad * 0.65, '#ffe596', 1.6, false)
        for (var ei = enemies.length - 1; ei >= 0; ei--) {
          if (hypot(enemies[ei].x - startX, enemies[ei].y - startY) <= bRad + enemies[ei].r) damageEnemy(enemies[ei], ei, 28 * db, 0, 0)
        }
        for (var pi = projectiles.length - 1; pi >= 0; pi--) {
          if (!projectiles[pi].fromPlayer && hypot(projectiles[pi].x - startX, projectiles[pi].y - startY) <= bRad) {
            triggerDeflectBonus(projectiles[pi].x, projectiles[pi].y); projectiles.splice(pi, 1)
          }
        }
      }
    }

    function triggerUlt() {
      if (state !== 'playing' || !player || player.energy < 100) return
      var st = getStats()
      player.energy = 0; ultWasReady = false; player.invuln = Math.max(player.invuln, 0.75)
      if (boonStack('overdrive') > 0) player.overdriveTimer = 4.0
      renderVitals(); audio.ult(); shake = 14
      toastText = CHARS[player.charId].ultName + '！'; toastTimer = 1.2
      addDecal(player.x, player.y, 120, CHARS[player.charId].accent, 2.5, true)

      if (player.charId === 'anon') {
        player.shield = Math.min(player.shield + 25, 120); renderVitals()
        blasts.push({ x: player.x, y: player.y, r: 270, color: '#f6a4be', life: 0.45, maxLife: 0.45, rune: true })
        for (var i = enemies.length - 1; i >= 0; i--) {
          if (hypot(enemies[i].x - player.x, enemies[i].y - player.y) < 310) damageEnemy(enemies[i], i, 82 * st.ultDmgMul, 0, 0, true)
        }
        for (var j = 0; j < projectiles.length; j++) {
          var pr = projectiles[j]
          if (!pr.fromPlayer) {
            pr.fromPlayer = true; pr.kind = 'star'; pr.trail = []
            var a = Math.atan2(pr.y - player.y, pr.x - player.x)
            pr.vx = Math.cos(a) * 540; pr.vy = Math.sin(a) * 540; pr.dmg = 50; pr.color = '#ffe596'
          }
        }
        for (var k = 0; k < 16; k++) {
          var ang = (Math.PI * 2 * k) / 16
          projectiles.push({ fromPlayer: true, kind: 'note', x: player.x, y: player.y, vx: Math.cos(ang) * 460, vy: Math.sin(ang) * 460, r: 10, dmg: 32 * st.ultDmgMul, life: 1.0, pierce: 2, color: '#ff9ec2', trail: [] })
        }
      } else if (player.charId === 'mutsumi') {
        slowmoTimer = 2.8
        blasts.push({ x: player.x, y: player.y, r: 240, color: '#74f0a8', life: 0.38, maxLife: 0.38, rune: true })
        for (var m = 0; m < 12; m++) {
          var ma = (Math.PI * 2 * m) / 12
          projectiles.push({ fromPlayer: true, kind: 'arrow', x: player.x, y: player.y, vx: Math.cos(ma) * 700, vy: Math.sin(ma) * 700, r: 11, dmg: 60 * st.ultDmgMul, life: 1.2, pierce: 6, forceCrit: true, color: '#86ffc0', trail: [] })
        }
      } else {
        player.shield = Math.min(player.shield + 50, 140); renderVitals()
        var targets = enemies.slice(0, 6)
        for (var t = 0; t < targets.length; t++) {
          var te = targets[t]
          blasts.push({ x: te.x, y: te.y, r: 110, color: '#8ec5ff', life: 0.45, maxLife: 0.45, rune: true })
          addBolt(te.x, 0, te.x, te.y, '#c4e4ff', 6); addDecal(te.x, te.y, 75, '#8ec5ff', 2.4, true)
          for (var ei = enemies.length - 1; ei >= 0; ei--) {
            if (hypot(enemies[ei].x - te.x, enemies[ei].y - te.y) <= 112 + enemies[ei].r) damageEnemy(enemies[ei], ei, 90 * st.ultDmgMul, 0, 0, true)
          }
        }
        projectiles = projectiles.filter(function (p) { return p.fromPlayer })
      }
    }

    /* ---- 敌方弹幕与 AI ---- */
    function fireEnemySpike(x, y, ang, speed, kind) {
      var mul = stageNum > 20 ? 1.28 : stageNum > 10 ? 1.2 : 1
      projectiles.push({ fromPlayer: false, kind: kind || 'spike', x: x, y: y, vx: Math.cos(ang) * speed * mul, vy: Math.sin(ang) * speed * mul, r: 9, dmg: 1, life: 3.6, color: '#ff2e63', trail: [] })
    }

    function updateEnemies(dt) {
      var baseEdt = slowmoTimer > 0 ? dt * 0.28 : dt
      for (var i = enemies.length - 1; i >= 0; i--) {
        var e = enemies[i]
        if (e.flash > 0) e.flash -= dt
        if (e.slowTimer > 0) e.slowTimer -= dt
        if (e.shockTimer > 0) e.shockTimer -= dt
        var edt = e.slowTimer > 0 ? baseEdt * 0.7 : baseEdt
        var tx = player.x, ty = player.y
        if (decoys.length > 0 && hypot(decoys[0].x - e.x, decoys[0].y - e.y) < 280) { tx = decoys[0].x; ty = decoys[0].y }
        var dx = tx - e.x, dy = ty - e.y, dist = hypot(dx, dy) || 1, ang = Math.atan2(dy, dx)

        if (e.type === 'slime' || e.type === 'mini') {
          e.aiTimer -= edt
          if (e.aiTimer <= 0) { e.vx += (dx / dist) * 235; e.vy += (dy / dist) * 235; e.aiTimer = (e.type === 'mini' ? 0.7 : 1.0) + Math.random() * 0.4 }
          else { e.vx += (dx / dist) * e.speed * edt * 2.2; e.vy += (dy / dist) * e.speed * edt * 2.2 }
          e.vx *= 0.91; e.vy *= 0.91
        } else if (e.type === 'wisp' || e.type === 'splitter') {
          var desired = dist < 170 ? -1 : dist > 260 ? 1 : 0
          e.vx += ((dx / dist) * desired * e.speed - (dy / dist) * 52) * edt * 3
          e.vy += ((dy / dist) * desired * e.speed + (dx / dist) * 52) * edt * 3
          e.vx *= 0.92; e.vy *= 0.92; e.aiTimer -= edt
          if (e.aiTimer <= 0) {
            if (e.type === 'splitter') { fireEnemySpike(e.x, e.y, ang - 0.2, 200, 'spike'); fireEnemySpike(e.x, e.y, ang + 0.2, 200, 'spike'); e.aiTimer = 2.0 }
            else { fireEnemySpike(e.x, e.y, ang, 225, 'spike'); e.aiTimer = 1.7 + Math.random() * 0.5 }
          }
        } else if (e.type === 'turret') {
          e.rot += edt * 1.1; e.aiTimer -= edt
          if (e.aiTimer <= 0) {
            var arms = stageNum > 10 ? 6 : 4
            for (var a = 0; a < arms; a++) fireEnemySpike(e.x, e.y, e.rot + (Math.PI * 2 * a) / arms, 185, 'blade')
            e.aiTimer = stageNum > 10 ? 1.15 : 1.45
          }
        } else if (e.type === 'stalker') {
          if (e.state === 'chase') {
            e.vx += (dx / dist) * e.speed * edt * 3; e.vy += (dy / dist) * e.speed * edt * 3; e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
            if (e.aiTimer <= 0 && dist < 360) { e.state = 'telegraph'; e.aimAng = ang; e.dashTimer = 0.48; e.vx = 0; e.vy = 0 }
          } else if (e.state === 'telegraph') {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'dash'; e.dashTimer = 0.28; e.vx = Math.cos(e.aimAng) * 490; e.vy = Math.sin(e.aimAng) * 490 }
          } else {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'chase'; e.aiTimer = 1.3; e.vx *= 0.3; e.vy *= 0.3 }
          }
        } else if (e.type === 'midboss' || e.type === 'boss') {
          var isFinal = e.type === 'boss'
          if (isFinal && !e.phase2 && e.hp <= e.maxHp * 0.5) {
            e.phase2 = true; toastText = e.name + ' 进入狂想二阶段！'; toastTimer = 1.7; shake = 10
            blasts.push({ x: e.x, y: e.y, r: 160, color: '#ff2e63', life: 0.4, maxLife: 0.4 })
          }
          if (e.state === 'chase') {
            e.vx += (dx / dist) * e.speed * edt * 2.6; e.vy += (dy / dist) * e.speed * edt * 2.6; e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
            if (e.aiTimer <= 0) {
              e.pattern = (e.pattern + 1) % 4
              if (e.pattern === 0) {
                var cnt = isFinal ? (e.phase2 ? 7 : 5) : 4
                for (var k = 0; k < cnt; k++) fireEnemySpike(e.x, e.y, ang + (k - (cnt - 1) * 0.5) * 0.22, e.phase2 ? 260 : 225, 'blade')
                e.aiTimer = e.phase2 ? 0.95 : 1.25
              } else if (e.pattern === 1) {
                e.state = 'telegraph'; e.aimAng = ang; e.dashTimer = 0.5; e.vx = 0; e.vy = 0
              } else if (e.pattern === 2) {
                var rn = isFinal ? (e.phase2 ? 14 : 10) : 8
                for (var m = 0; m < rn; m++) fireEnemySpike(e.x, e.y, (Math.PI * 2 * m) / rn + elapsed, 195, 'spike')
                e.aiTimer = e.phase2 ? 1.0 : 1.35
              } else {
                hazards.push({ x: player.x, y: player.y, r: 58, timer: 1.05, maxTimer: 1.05 })
                if (e.phase2) hazards.push({ x: clamp(player.x + 110, 90, ARENA_W - 90), y: clamp(player.y - 60, 90, ARENA_H - 90), r: 54, timer: 1.15, maxTimer: 1.15 })
                e.aiTimer = 1.1
              }
            }
          } else if (e.state === 'telegraph') {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'dash'; e.dashTimer = 0.34; var ds = e.phase2 ? 540 : 460; e.vx = Math.cos(e.aimAng) * ds; e.vy = Math.sin(e.aimAng) * ds }
          } else {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'chase'; e.aiTimer = 1.15; e.vx *= 0.25; e.vy *= 0.25 }
          }
        }
        e.x += e.vx * edt; e.y += e.vy * edt
        resolveWorldCollision(e)
        if (hypot(player.x - e.x, player.y - e.y) < player.r + e.r - 4) {
          var contactDmg = (e.type === 'boss' || e.type === 'midboss') ? 22 : e.type === 'stalker' ? 18 : 14
          damagePlayer(e.x, e.y, contactDmg)
        }
      }
    }

    /* ---- 主帧更新 ---- */
    function step(dt) {
      elapsed += dt
      if (shake > 0) shake = Math.max(0, shake - dt * 28)
      if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt)
      if (slowmoTimer > 0) slowmoTimer = Math.max(0, slowmoTimer - dt)
      if (hitstop > 0) { hitstop -= dt; return }
      if (state !== 'playing' || !player) return

      var st = getStats()
      var summonDmgMul = st.hidden.summon ? 1.35 : 1
      var summonCdMul = st.hidden.summon ? 0.7 : 1

      if (player.invuln > 0) player.invuln -= dt
      if (player.hurtTimer > 0) player.hurtTimer -= dt
      if (player.dashCd > 0) player.dashCd -= dt
      if (player.atkCd > 0) player.atkCd -= dt
      if (player.atkAnim > 0) player.atkAnim -= dt
      if (player.overdriveTimer > 0) player.overdriveTimer -= dt
      if (player.comboReset > 0) { player.comboReset -= dt; if (player.comboReset <= 0) player.combo = 0 }

      /* 月蓝发带：每 9 秒自动补 20 点护盾 */
      var ribbonLv = relicLv('sakiko_ribbon')
      if (ribbonLv > 0 && enemies.length > 0) {
        ribbonShieldTimer += dt
        if (ribbonShieldTimer >= Math.max(5.5, 9 - (ribbonLv - 1) * 1.4)) {
          ribbonShieldTimer = 0
          if (player.shield < 80 + ribbonLv * 25) { player.shield = Math.min(80 + ribbonLv * 25, player.shield + 20); renderVitals() }
        }
      }

      /* LIVE 悬浮音箱自动开火 */
      var ampLv = relicLv('amp_turret')
      if (ampLv > 0 && enemies.length > 0) {
        ampTimer -= dt
        if (ampTimer <= 0) {
          ampTimer = Math.max(0.32, (0.85 - (ampLv - 1) * 0.14) * summonCdMul)
          var ax = player.x + Math.cos(elapsed * 2.4) * 34, ay = player.y + Math.sin(elapsed * 2.4) * 34
          var nearest = enemies[0], bestD = 9999
          for (var ai = 0; ai < enemies.length; ai++) {
            var ad = hypot(enemies[ai].x - ax, enemies[ai].y - ay)
            if (ad < bestD) { bestD = ad; nearest = enemies[ai] }
          }
          var aang = Math.atan2(nearest.y - ay, nearest.x - ax)
          projectiles.push({ fromPlayer: true, kind: 'note', x: ax, y: ay, vx: Math.cos(aang) * 540, vy: Math.sin(aang) * 540, r: 8, dmg: 18 * ampLv * summonDmgMul, life: 0.9, pierce: 0, color: '#77bbdd', trail: [] })
        }
      }

      /* RiNG 演出门票：周期召唤追击星影替身 */
      var ticketLv = relicLv('live_ticket')
      if (ticketLv > 0 && enemies.length > 0) {
        ticketTimer -= dt
        if (ticketTimer <= 0) {
          ticketTimer = Math.max(2.6, (5.5 - (ticketLv - 1) * 0.8) * summonCdMul)
          minions.push({ x: player.x, y: player.y, dmg: 42 * ticketLv * summonDmgMul, life: 4.0 })
        }
      }
      for (var mi = minions.length - 1; mi >= 0; mi--) {
        var mn = minions[mi]; mn.life -= dt
        if (mn.life <= 0 || enemies.length === 0) { minions.splice(mi, 1); continue }
        var target = enemies[0], md = 9999
        for (var ei0 = 0; ei0 < enemies.length; ei0++) {
          var d0 = hypot(enemies[ei0].x - mn.x, enemies[ei0].y - mn.y)
          if (d0 < md) { md = d0; target = enemies[ei0] }
        }
        var mang = Math.atan2(target.y - mn.y, target.x - mn.x)
        mn.x += Math.cos(mang) * 290 * dt; mn.y += Math.sin(mang) * 290 * dt
        if (md < target.r + 16) {
          blasts.push({ x: mn.x, y: mn.y, r: 82, color: '#f6a4be', life: 0.28, maxLife: 0.28, rune: true })
          for (var em = enemies.length - 1; em >= 0; em--) {
            if (hypot(enemies[em].x - mn.x, enemies[em].y - mn.y) <= 86 + enemies[em].r) damageEnemy(enemies[em], em, mn.dmg, 0, 0)
          }
          minions.splice(mi, 1)
        }
      }

      /* 春日影乐谱：两枚环绕金音符 */
      var scoreLv = relicLv('haruhikage_score')
      if (scoreLv > 0) {
        var orbitSpd = st.hidden.summon ? 4.6 : 3.4
        for (var oi = 0; oi < 2; oi++) {
          var oang = elapsed * orbitSpd + oi * Math.PI
          var ox = player.x + Math.cos(oang) * 54, oy = player.y + Math.sin(oang) * 54
          for (var op = projectiles.length - 1; op >= 0; op--) {
            if (!projectiles[op].fromPlayer && hypot(projectiles[op].x - ox, projectiles[op].y - oy) < 18) {
              spawnSparks(ox, oy, '#ffe596', 5); triggerDeflectBonus(ox, oy); projectiles.splice(op, 1)
            }
          }
          for (var oe = enemies.length - 1; oe >= 0; oe--) {
            var enO = enemies[oe]
            if ((!enO.orbitHitCd || elapsed > enO.orbitHitCd) && hypot(enO.x - ox, enO.y - oy) < enO.r + 14) {
              enO.orbitHitCd = elapsed + 0.42
              damageEnemy(enO, oe, 18 * scoreLv * summonDmgMul, 0, 0)
            }
          }
        }
      }

      /* 混响延迟踏板回声引爆 */
      for (var ei1 = delayedEchoes.length - 1; ei1 >= 0; ei1--) {
        var ec = delayedEchoes[ei1]; ec.timer -= dt
        if (ec.timer <= 0) {
          blasts.push({ x: ec.x, y: ec.y, r: ec.r, color: ec.color, life: 0.24, maxLife: 0.24, rune: true })
          for (var eci = enemies.length - 1; eci >= 0; eci--) {
            if (hypot(enemies[eci].x - ec.x, enemies[eci].y - ec.y) <= ec.r + enemies[eci].r) damageEnemy(enemies[eci], eci, ec.dmg, 0, 0, ec.forceCrit, true)
          }
          delayedEchoes.splice(ei1, 1)
        }
      }

      if (player.dashTime > 0) {
        player.dashTime -= dt; player.vx = player.dashDx * 580; player.vy = player.dashDy * 580
        ghosts.push({ x: player.x, y: player.y, facing: player.facing, life: 0.2, maxLife: 0.2 })
      } else {
        var mx = 0, my = 0
        if (keys.KeyW || keys.ArrowUp) my -= 1
        if (keys.KeyS || keys.ArrowDown) my += 1
        if (keys.KeyA || keys.ArrowLeft) mx -= 1
        if (keys.KeyD || keys.ArrowRight) mx += 1
        if (Math.abs(joyVec.x) > 0.08 || Math.abs(joyVec.y) > 0.08) { mx = joyVec.x; my = joyVec.y }
        var mlen = hypot(mx, my)
        if (mlen > 0.01) {
          mx /= mlen; my /= mlen
          player.vx += (mx * st.speed - player.vx) * Math.min(1, dt * 16)
          player.vy += (my * st.speed - player.vy) * Math.min(1, dt * 16)
          player.walkPhase += dt * 14
          if (!mouseArena.active) player.aim = Math.atan2(my, mx)
          if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1
        } else {
          player.vx *= Math.pow(0.001, dt); player.vy *= Math.pow(0.001, dt)
        }
      }

      if (mouseArena.active) {
        player.aim = Math.atan2(mouseArena.y - player.y, mouseArena.x - player.x)
        if (Math.abs(mouseArena.x - player.x) > 6) player.facing = mouseArena.x >= player.x ? 1 : -1
      }

      player.x += player.vx * dt; player.y += player.vy * dt
      resolveWorldCollision(player)

      if (hazardLevel > 0 && enemies.length > 0) {
        hazardTimer -= dt
        if (hazardTimer <= 0) {
          for (var hc = 0; hc < Math.min(2, hazardLevel); hc++) {
            hazards.push({ x: clamp(player.x + (Math.random() - 0.5) * 180, 90, ARENA_W - 90), y: clamp(player.y + (Math.random() - 0.5) * 140, 90, ARENA_H - 90), r: 52, timer: 1.15, maxTimer: 1.15 })
          }
          hazardTimer = Math.max(1.9, 3.8 - hazardLevel * 0.45)
        }
      }
      for (var hi = hazards.length - 1; hi >= 0; hi--) {
        var hz = hazards[hi]; hz.timer -= dt
        if (hz.timer <= 0) {
          blasts.push({ x: hz.x, y: hz.y, r: hz.r, color: '#ff2e63', life: 0.28, maxLife: 0.28 })
          bolts.push({ pts: makeLightningPoints(hz.x, Math.max(0, hz.y - 200), hz.x, hz.y, 7, 24), color: '#ff5c8a', width: 4.5, life: 0.22, maxLife: 0.22 })
          addDecal(hz.x, hz.y, hz.r * 0.7, '#ff2e63', 2.0, false)
          if (hypot(player.x - hz.x, player.y - hz.y) <= hz.r + player.r - 6) damagePlayer(hz.x, hz.y, 22)
          hazards.splice(hi, 1)
        }
      }
      for (var di = decoys.length - 1; di >= 0; di--) {
        var dc = decoys[di]; dc.life -= dt
        if (dc.life <= 0) {
          blasts.push({ x: dc.x, y: dc.y, r: 84, color: '#74f0a8', life: 0.26, maxLife: 0.26, rune: true })
          addDecal(dc.x, dc.y, 55, '#74d99f', 1.8, false)
          for (var ei = enemies.length - 1; ei >= 0; ei--) {
            if (hypot(enemies[ei].x - dc.x, enemies[ei].y - dc.y) <= 86 + enemies[ei].r) damageEnemy(enemies[ei], ei, 30, 0, 0)
          }
          decoys.splice(di, 1)
        }
      }

      updateEnemies(dt)

      var pdt = slowmoTimer > 0 ? dt * 0.28 : dt
      for (var pi = projectiles.length - 1; pi >= 0; pi--) {
        var pr = projectiles[pi], stepDt = pr.fromPlayer ? dt : pdt
        if (pr.trail) { pr.trail.push({ x: pr.x, y: pr.y }); if (pr.trail.length > (pr.fromPlayer ? 9 : 6)) pr.trail.shift() }
        pr.x += pr.vx * stepDt; pr.y += pr.vy * stepDt; pr.life -= stepDt
        if (pr.life <= 0 || pointHitsPillar(pr.x, pr.y, pr.r * 0.55)) { spawnSparks(pr.x, pr.y, pr.color, 4); projectiles.splice(pi, 1); continue }
        if (pr.fromPlayer) {
          if (!pr.hitIds) pr.hitIds = []
          var removePr = false
          for (var ei2 = enemies.length - 1; ei2 >= 0; ei2--) {
            var en = enemies[ei2]
            if (pr.hitIds.indexOf(en) !== -1) continue
            if (hypot(en.x - pr.x, en.y - pr.y) < en.r + pr.r) {
              pr.hitIds.push(en); damageEnemy(en, ei2, pr.dmg, pr.vx * 0.25, pr.vy * 0.25, pr.forceCrit)
              if ((pr.pierce || 0) > 0) pr.pierce--
              else { removePr = true; break }
            }
          }
          if (removePr) projectiles.splice(pi, 1)
        } else {
          if (hypot(player.x - pr.x, player.y - pr.y) < player.r + pr.r - 3) { damagePlayer(pr.x, pr.y, pr.kind === 'blade' ? 16 : 14); projectiles.splice(pi, 1) }
        }
      }

      for (var ki = pickups.length - 1; ki >= 0; ki--) {
        var pk = pickups[ki]; pk.life -= dt
        if (pk.life <= 0) { pickups.splice(ki, 1); continue }
        if (hypot(player.x - pk.x, player.y - pk.y) < player.r + 16) {
          if (pk.type === 'heart') {
            if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 22); renderVitals(); floatTexts.push({ x: pk.x, y: pk.y - 10, text: '+22 HP', color: '#ff9ec0', life: 0.85, maxLife: 0.85 }) }
            else addScore(90, pk.x, pk.y, '满血 +90')
          } else addScore(60, pk.x, pk.y)
          audio.heal(); spawnSparks(pk.x, pk.y, '#ffe596', 8); pickups.splice(ki, 1)
        }
      }

      for (var si = slashes.length - 1; si >= 0; si--) { slashes[si].life -= dt; if (slashes[si].life <= 0) slashes.splice(si, 1) }
      for (var bi = blasts.length - 1; bi >= 0; bi--) { blasts[bi].life -= dt; if (blasts[bi].life <= 0) blasts.splice(bi, 1) }
      for (var lbi = bolts.length - 1; lbi >= 0; lbi--) { bolts[lbi].life -= dt; if (bolts[lbi].life <= 0) bolts.splice(lbi, 1) }
      for (var dci = decals.length - 1; dci >= 0; dci--) { decals[dci].life -= dt; if (decals[dci].life <= 0) decals.splice(dci, 1) }
      for (var gi = ghosts.length - 1; gi >= 0; gi--) { ghosts[gi].life -= dt; if (ghosts[gi].life <= 0) ghosts.splice(gi, 1) }
      for (var spi = sparks.length - 1; spi >= 0; spi--) { var spk = sparks[spi]; spk.x += spk.vx * dt; spk.y += spk.vy * dt; spk.vx *= 0.88; spk.vy *= 0.88; spk.life -= dt; if (spk.life <= 0) sparks.splice(spi, 1) }
      for (var ti = particles.length - 1; ti >= 0; ti--) { var pt = particles[ti]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.93; pt.vy *= 0.93; pt.life -= dt; if (pt.life <= 0) particles.splice(ti, 1) }
      for (var fi2 = floatTexts.length - 1; fi2 >= 0; fi2--) { floatTexts[fi2].y -= 28 * dt; floatTexts[fi2].life -= dt; if (floatTexts[fi2].life <= 0) floatTexts.splice(fi2, 1) }
      if (portalOpen) { portalPulse += dt; if (hypot(player.x - ARENA_W * 0.5, player.y - 68) < 34) loadStage(stageNum + 1) }
    }

    /* ---- 五幕精美建筑场景渲染管线 ---- */
    function drawArena() {
      var sc = getScene(stageNum)
      var id = sc.id

      if (id === 'courtyard') {
        /* 第一幕：月夜星庭（深蓝石砖 + 银蓝星盘 + 四角暖光石灯） */
        var bg1 = ctx.createRadialGradient(ARENA_W * 0.5, ARENA_H * 0.45, 40, ARENA_W * 0.5, ARENA_H * 0.5, 560)
        bg1.addColorStop(0, '#121d38'); bg1.addColorStop(1, '#090f20')
        ctx.fillStyle = bg1; ctx.fillRect(0, 0, ARENA_W, ARENA_H)

        ctx.strokeStyle = 'rgba(136, 174, 236, 0.08)'; ctx.lineWidth = 1
        for (var gx = WALL_T; gx <= ARENA_W - WALL_T; gx += 48) { ctx.beginPath(); ctx.moveTo(gx, WALL_T); ctx.lineTo(gx, ARENA_H - WALL_T); ctx.stroke() }
        for (var gy = WALL_T; gy <= ARENA_H - WALL_T; gy += 48) { ctx.beginPath(); ctx.moveTo(WALL_T, gy); ctx.lineTo(ARENA_W - WALL_T, gy); ctx.stroke() }

        /* 中央银蓝星盘法阵 */
        ctx.save(); ctx.translate(ARENA_W * 0.5, ARENA_H * 0.5)
        ctx.strokeStyle = 'rgba(180, 212, 255, 0.14)'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke()
        for (var c1 = 0; c1 < 8; c1++) {
          var a1 = (Math.PI * 2 * c1) / 8
          ctx.beginPath(); ctx.moveTo(Math.cos(a1) * 74, Math.sin(a1) * 74); ctx.lineTo(Math.cos(a1) * 112, Math.sin(a1) * 112); ctx.stroke()
        }
        ctx.restore()
      } else if (id === 'cathedral') {
        /* 第二幕：玫瑰彩窗教堂（黑曜石中殿 + 金边绯红地毯 + 巨型彩绘玫瑰窗投影光斑） */
        var bg2 = ctx.createLinearGradient(0, 0, 0, ARENA_H)
        bg2.addColorStop(0, '#190f29'); bg2.addColorStop(0.5, '#110b1f'); bg2.addColorStop(1, '#0b0715')
        ctx.fillStyle = bg2; ctx.fillRect(0, 0, ARENA_W, ARENA_H)

        /* 斜向菱格大理石纹 */
        ctx.strokeStyle = 'rgba(216, 179, 106, 0.06)'; ctx.lineWidth = 1
        for (var d = -ARENA_H; d < ARENA_W + ARENA_H; d += 56) {
          ctx.beginPath(); ctx.moveTo(d, WALL_T); ctx.lineTo(d + ARENA_H, ARENA_H - WALL_T); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(d, WALL_T); ctx.lineTo(d - ARENA_H, ARENA_H - WALL_T); ctx.stroke()
        }

        /* 中央金边绯红天鹅绒红毯 */
        ctx.fillStyle = 'rgba(92, 18, 46, 0.56)'
        ctx.fillRect(ARENA_W * 0.5 - 78, WALL_T, 156, ARENA_H - WALL_T * 2)
        ctx.strokeStyle = 'rgba(226, 190, 114, 0.42)'; ctx.lineWidth = 2
        ctx.strokeRect(ARENA_W * 0.5 - 72, WALL_T + 2, 144, ARENA_H - WALL_T * 2 - 4)

        /* 巨型哥特彩色玫瑰窗地面投影 */
        ctx.save(); ctx.translate(ARENA_W * 0.5, ARENA_H * 0.47)
        var roseColors = ['rgba(104, 162, 255, 0.14)', 'rgba(246, 128, 176, 0.15)', 'rgba(176, 118, 255, 0.13)', 'rgba(248, 214, 128, 0.14)']
        for (var rw = 0; rw < 12; rw++) {
          var angA = (Math.PI * 2 * rw) / 12 + Math.sin(elapsed * 0.25) * 0.02
          var angB = (Math.PI * 2 * (rw + 1)) / 12 + Math.sin(elapsed * 0.25) * 0.02
          ctx.fillStyle = roseColors[rw % roseColors.length]
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 168, angA, angB); ctx.closePath(); ctx.fill()
        }
        ctx.strokeStyle = 'rgba(232, 198, 130, 0.24)'; ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(0, 0, 168, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()

        /* 两侧哥特彩窗斜射光束 */
        var beamsX = [175, 785]
        for (var bx = 0; bx < beamsX.length; bx++) {
          var bgBeam = ctx.createLinearGradient(beamsX[bx], WALL_T, beamsX[bx] + (bx === 0 ? 110 : -110), 270)
          bgBeam.addColorStop(0, bx === 0 ? 'rgba(116, 172, 255, 0.16)' : 'rgba(246, 138, 186, 0.16)')
          bgBeam.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = bgBeam
          ctx.beginPath()
          ctx.moveTo(beamsX[bx] - 42, WALL_T); ctx.lineTo(beamsX[bx] + 42, WALL_T)
          ctx.lineTo(beamsX[bx] + (bx === 0 ? 150 : -150) + 60, 290)
          ctx.lineTo(beamsX[bx] + (bx === 0 ? 150 : -150) - 60, 290)
          ctx.closePath(); ctx.fill()
        }
      } else if (id === 'rooftop') {
        /* 第三幕：樱雨天台（湿润夜色木纹与混凝土天台 + 积水月影 + 雨滴涟漪） */
        var bg3 = ctx.createLinearGradient(0, 0, ARENA_W, ARENA_H)
        bg3.addColorStop(0, '#171127'); bg3.addColorStop(0.55, '#111426'); bg3.addColorStop(1, '#1a1126')
        ctx.fillStyle = bg3; ctx.fillRect(0, 0, ARENA_W, ARENA_H)

        /* 天台排水板缝与月光反光积水 */
        ctx.strokeStyle = 'rgba(255, 192, 218, 0.06)'; ctx.lineWidth = 1
        for (var ry = WALL_T; ry <= ARENA_H - WALL_T; ry += 36) { ctx.beginPath(); ctx.moveTo(WALL_T, ry); ctx.lineTo(ARENA_W - WALL_T, ry); ctx.stroke() }
        var puddles = [[280, 210, 92, 46], [690, 380, 108, 52], [490, 310, 118, 56]]
        for (var pu = 0; pu < puddles.length; pu++) {
          var pd = puddles[pu]
          var pGrad = ctx.createRadialGradient(pd[0], pd[1], 6, pd[0], pd[1], pd[2])
          pGrad.addColorStop(0, 'rgba(182, 212, 255, 0.13)'); pGrad.addColorStop(0.7, 'rgba(255, 176, 208, 0.08)'); pGrad.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = pGrad; ctx.beginPath(); ctx.ellipse(pd[0], pd[1], pd[2], pd[3], 0, 0, Math.PI * 2); ctx.fill()
        }
        /* 动态雨滴涟漪 */
        for (var ri = 0; ri < rainRipples.length; ri++) {
          var rrp = rainRipples[ri], t = (elapsed + rrp.phase) % 2.2
          if (t < 1.1) {
            var rf = t / 1.1
            ctx.strokeStyle = 'rgba(210, 228, 255, ' + ((1 - rf) * 0.28).toFixed(3) + ')'
            ctx.lineWidth = 1.2
            ctx.beginPath(); ctx.ellipse(rrp.x, rrp.y, 4 + rf * 24, 2 + rf * 12, 0, 0, Math.PI * 2); ctx.stroke()
          }
        }
      } else if (id === 'opera') {
        /* 第四幕：深渊剧场（绯红暗金舞台木板 + 交错扫射聚光灯 + 金色破碎钟盘纹饰） */
        var bg4 = ctx.createRadialGradient(ARENA_W * 0.5, 140, 30, ARENA_W * 0.5, ARENA_H * 0.55, 580)
        bg4.addColorStop(0, '#2a0f1f'); bg4.addColorStop(0.6, '#170913'); bg4.addColorStop(1, '#0c050a')
        ctx.fillStyle = bg4; ctx.fillRect(0, 0, ARENA_W, ARENA_H)

        /* 弧形舞台木纹 */
        ctx.strokeStyle = 'rgba(232, 180, 108, 0.08)'; ctx.lineWidth = 1
        for (var op = 140; op <= 640; op += 42) {
          ctx.beginPath(); ctx.arc(ARENA_W * 0.5, -120, op, 0.35, Math.PI - 0.35); ctx.stroke()
        }

        /* 剧场双侧缓缓摇摆的追光灯束 */
        var sweep = Math.sin(elapsed * 0.65) * 120
        var spotA = ctx.createLinearGradient(140, WALL_T, 440 + sweep, ARENA_H - WALL_T)
        spotA.addColorStop(0, 'rgba(255, 224, 154, 0.16)'); spotA.addColorStop(1, 'rgba(255, 120, 160, 0)')
        ctx.fillStyle = spotA
        ctx.beginPath(); ctx.moveTo(100, WALL_T); ctx.lineTo(190, WALL_T); ctx.lineTo(540 + sweep, ARENA_H - WALL_T); ctx.lineTo(350 + sweep, ARENA_H - WALL_T); ctx.closePath(); ctx.fill()

        var spotB = ctx.createLinearGradient(ARENA_W - 140, WALL_T, 520 - sweep, ARENA_H - WALL_T)
        spotB.addColorStop(0, 'rgba(255, 118, 168, 0.16)'); spotB.addColorStop(1, 'rgba(132, 162, 255, 0)')
        ctx.fillStyle = spotB
        ctx.beginPath(); ctx.moveTo(ARENA_W - 190, WALL_T); ctx.lineTo(ARENA_W - 100, WALL_T); ctx.lineTo(610 - sweep, ARENA_H - WALL_T); ctx.lineTo(420 - sweep, ARENA_H - WALL_T); ctx.closePath(); ctx.fill()

        /* 中央暗金钟盘与月牙舞台纹 */
        ctx.save(); ctx.translate(ARENA_W * 0.5, ARENA_H * 0.52)
        ctx.strokeStyle = 'rgba(242, 200, 120, 0.2)'; ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(0, 0, 124, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke()
        for (var hr = 0; hr < 12; hr++) {
          var ha = (Math.PI * 2 * hr) / 12
          ctx.beginPath(); ctx.moveTo(Math.cos(ha) * 108, Math.sin(ha) * 108); ctx.lineTo(Math.cos(ha) * 124, Math.sin(ha) * 124); ctx.stroke()
        }
        ctx.restore()
      } else {
        /* 第五幕（无尽模式）：星海彼岸（极光镜湖 + 连线星图 + 幻光星尘） */
        var bg5 = ctx.createRadialGradient(ARENA_W * 0.5, ARENA_H * 0.5, 40, ARENA_W * 0.5, ARENA_H * 0.5, 580)
        bg5.addColorStop(0, '#0e1d40'); bg5.addColorStop(0.55, '#071128'); bg5.addColorStop(1, '#040814')
        ctx.fillStyle = bg5; ctx.fillRect(0, 0, ARENA_W, ARENA_H)

        /* 流动极光纱带 */
        var aur = ctx.createLinearGradient(0, WALL_T, ARENA_W, ARENA_H - WALL_T)
        aur.addColorStop(0, 'rgba(116, 217, 190, 0.08)'); aur.addColorStop(0.5, 'rgba(142, 186, 255, 0.13)'); aur.addColorStop(1, 'rgba(246, 164, 190, 0.1)')
        ctx.fillStyle = aur
        ctx.beginPath()
        ctx.moveTo(WALL_T, ARENA_H * 0.35)
        ctx.bezierCurveTo(320, ARENA_H * 0.18 + Math.sin(elapsed * 0.8) * 35, 640, ARENA_H * 0.62 - Math.sin(elapsed * 0.8) * 35, ARENA_W - WALL_T, ARENA_H * 0.42)
        ctx.lineTo(ARENA_W - WALL_T, ARENA_H * 0.68)
        ctx.bezierCurveTo(640, ARENA_H * 0.82 - Math.sin(elapsed * 0.8) * 30, 320, ARENA_H * 0.44 + Math.sin(elapsed * 0.8) * 30, WALL_T, ARENA_H * 0.58)
        ctx.closePath(); ctx.fill()

        /* 水底星图连线 */
        ctx.strokeStyle = 'rgba(176, 214, 255, 0.11)'; ctx.lineWidth = 1
        for (var s1 = 0; s1 < astralStars.length; s1++) {
          var stA = astralStars[s1]
          ctx.fillStyle = 'rgba(220, 238, 255, ' + (0.28 + 0.25 * Math.sin(elapsed * 2 + stA.p)).toFixed(2) + ')'
          ctx.beginPath(); ctx.arc(stA.x, stA.y, stA.r, 0, Math.PI * 2); ctx.fill()
          if (s1 > 0 && hypot(stA.x - astralStars[s1 - 1].x, stA.y - astralStars[s1 - 1].y) < 170) {
            ctx.beginPath(); ctx.moveTo(stA.x, stA.y); ctx.lineTo(astralStars[s1 - 1].x, astralStars[s1 - 1].y); ctx.stroke()
          }
        }
      }

      /* 地面焦痕与星阵残留 */
      for (var dc = 0; dc < decals.length; dc++) {
        var d = decals[dc], da = Math.max(0, d.life / d.maxLife)
        ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = da * 0.36; ctx.strokeStyle = d.color; ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.stroke()
        if (d.rune) { ctx.rotate(d.rot); ctx.strokeRect(-d.r * 0.55, -d.r * 0.55, d.r * 1.1, d.r * 1.1); ctx.rotate(Math.PI * 0.25); ctx.strokeRect(-d.r * 0.55, -d.r * 0.55, d.r * 1.1, d.r * 1.1) }
        ctx.restore()
      }

      /* 场景定制围墙与描边 */
      var wallFill = id === 'cathedral' ? '#1f1530' : id === 'rooftop' ? '#1e1930' : id === 'opera' ? '#2c111e' : id === 'astral' ? '#0e1d38' : '#18223d'
      var wallBorder = id === 'cathedral' ? 'rgba(232, 196, 122, 0.42)' : id === 'rooftop' ? 'rgba(255, 186, 214, 0.3)' : id === 'opera' ? 'rgba(244, 194, 114, 0.45)' : id === 'astral' ? 'rgba(148, 224, 255, 0.42)' : 'rgba(176, 206, 255, 0.24)'
      ctx.fillStyle = wallFill
      ctx.fillRect(0, 0, ARENA_W, WALL_T); ctx.fillRect(0, ARENA_H - WALL_T, ARENA_W, WALL_T)
      ctx.fillRect(0, 0, WALL_T, ARENA_H); ctx.fillRect(ARENA_W - WALL_T, 0, WALL_T, ARENA_H)
      ctx.strokeStyle = wallBorder; ctx.lineWidth = 2
      ctx.strokeRect(WALL_T, WALL_T, ARENA_W - WALL_T * 2, ARENA_H - WALL_T * 2)

      /* 四角定制灯火（石灯 / 教堂烛台 / 天台夜灯 / 剧场壁灯 / 星晶塔） */
      var lampColor = id === 'cathedral' ? '255, 206, 128' : id === 'rooftop' ? '255, 178, 208' : id === 'opera' ? '255, 148, 132' : id === 'astral' ? '146, 228, 255' : '248, 226, 168'
      var lamps = [[WALL_T + 18, WALL_T + 18], [ARENA_W - WALL_T - 18, WALL_T + 18], [WALL_T + 18, ARENA_H - WALL_T - 18], [ARENA_W - WALL_T - 18, ARENA_H - WALL_T - 18]]
      for (var li = 0; li < lamps.length; li++) {
        var lx = lamps[li][0], ly = lamps[li][1], flicker = 72 + Math.sin(elapsed * 5 + li * 1.7) * 6
        var grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, flicker)
        grad.addColorStop(0, 'rgba(' + lampColor + ', 0.42)'); grad.addColorStop(1, 'rgba(' + lampColor + ', 0)')
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, flicker, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#fff8df'; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill()
      }

      if (portalOpen) {
        var px = ARENA_W * 0.5, py = 68, pr = 26 + Math.sin(portalPulse * 5) * 3
        var pgrad = ctx.createRadialGradient(px, py, 4, px, py, pr + 28)
        pgrad.addColorStop(0, 'rgba(255, 232, 244, 0.95)'); pgrad.addColorStop(0.45, 'rgba(246, 164, 190, 0.55)'); pgrad.addColorStop(1, 'rgba(132, 182, 255, 0)')
        ctx.fillStyle = pgrad; ctx.beginPath(); ctx.arc(px, py, pr + 28, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = '#ffdbe8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = '#fff5f9'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(stageNum === 20 ? '无尽门' : '星门', px, py + 4)
      }

      /* 场景定制立柱（石柱 / 教堂金顶柱 / 天台玻璃天窗 / 剧场绒柱 / 水晶方尖碑） */
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i]
        ctx.fillStyle = 'rgba(4, 6, 14, 0.54)'; ctx.fillRect(p.x + 6, p.y + 9, p.w, p.h)
        if (id === 'cathedral') {
          ctx.fillStyle = '#251a3b'; ctx.fillRect(p.x, p.y, p.w, p.h)
          ctx.fillStyle = '#362754'; ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, p.h - 14)
          ctx.strokeStyle = 'rgba(232, 196, 122, 0.52)'; ctx.lineWidth = 1.6; ctx.strokeRect(p.x, p.y, p.w, p.h)
          ctx.strokeRect(p.x + 6, p.y + 6, p.w - 12, p.h - 18)
        } else if (id === 'rooftop') {
          ctx.fillStyle = '#1d263d'; ctx.fillRect(p.x, p.y, p.w, p.h)
          ctx.fillStyle = 'rgba(148, 196, 255, 0.24)'; ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8)
          ctx.strokeStyle = 'rgba(255, 190, 218, 0.42)'; ctx.lineWidth = 1.6; ctx.strokeRect(p.x, p.y, p.w, p.h)
          ctx.beginPath(); ctx.moveTo(p.x + 4, p.y + p.h * 0.5); ctx.lineTo(p.x + p.w - 4, p.y + p.h * 0.5); ctx.stroke()
        } else if (id === 'opera') {
          ctx.fillStyle = '#381326'; ctx.fillRect(p.x, p.y, p.w, p.h)
          ctx.fillStyle = '#521a35'; ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, p.h - 12)
          ctx.strokeStyle = 'rgba(244, 198, 118, 0.58)'; ctx.lineWidth = 1.8; ctx.strokeRect(p.x, p.y, p.w, p.h)
        } else if (id === 'astral') {
          ctx.fillStyle = '#122c52'; ctx.fillRect(p.x, p.y, p.w, p.h)
          ctx.fillStyle = 'rgba(136, 224, 255, 0.28)'; ctx.fillRect(p.x + 5, p.y + 5, p.w - 10, p.h - 10)
          ctx.strokeStyle = 'rgba(156, 232, 255, 0.65)'; ctx.lineWidth = 1.8; ctx.strokeRect(p.x, p.y, p.w, p.h)
        } else {
          ctx.fillStyle = '#1b2644'; ctx.fillRect(p.x, p.y, p.w, p.h)
          ctx.fillStyle = '#25345c'; ctx.fillRect(p.x + 3, p.y + 3, p.w - 6, p.h - 12)
          ctx.strokeStyle = 'rgba(176, 206, 255, 0.26)'; ctx.lineWidth = 1.5; ctx.strokeRect(p.x, p.y, p.w, p.h)
        }
      }

      for (var hi = 0; hi < hazards.length; hi++) {
        var hz = hazards[hi], ratio = 1 - hz.timer / hz.maxTimer
        ctx.save(); ctx.fillStyle = 'rgba(255, 46, 99, ' + (0.12 + ratio * 0.26).toFixed(2) + ')'
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2.2
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r * ratio, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
      }
    }

    function drawChibiHero(charId, x, y, facing, walkPhase, aim, atkAnim, hurtTimer, alpha, hasShield, ultReady) {
      var ch = CHARS[charId] || CHARS.anon
      ctx.save(); ctx.translate(x, y)
      if (alpha < 1) ctx.globalAlpha = alpha
      if (ultReady) {
        ctx.save(); ctx.rotate(elapsed * 2.2); ctx.strokeStyle = 'rgba(255, 230, 140, 0.9)'; ctx.lineWidth = 2.4; ctx.setLineDash([10, 6])
        ctx.beginPath(); ctx.arc(0, 6, 28 + Math.sin(elapsed * 7) * 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
      }
      if (hasShield) { ctx.strokeStyle = 'rgba(142, 197, 255, 0.72)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -2, 23 + Math.sin(elapsed * 5) * 1.5, 0, Math.PI * 2); ctx.stroke() }
      var bob = Math.sin(walkPhase) * 2.2, step = Math.sin(walkPhase) * 4
      ctx.fillStyle = 'rgba(3, 6, 16, 0.48)'; ctx.beginPath(); ctx.ellipse(0, 16, 13, 5.5, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#222b45'; ctx.fillRect(-6, 9 + step * 0.4, 4.5, 7); ctx.fillRect(1.5, 9 - step * 0.4, 4.5, 7)
      if (charId === 'sakiko') { ctx.fillStyle = ch.hairBack; ctx.beginPath(); ctx.ellipse(0, 2 + bob * 0.3, 14, 15, 0, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = ch.outfit; ctx.beginPath(); ctx.moveTo(-10, 1); ctx.lineTo(10, 1); ctx.lineTo(12, 11 + bob * 0.3); ctx.lineTo(-12, 11 + bob * 0.3); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#f4f6ff'; ctx.beginPath(); ctx.moveTo(-7, 1); ctx.lineTo(7, 1); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill()
      ctx.fillStyle = ch.accent; ctx.beginPath(); ctx.arc(0, 5.5, 2.7, 0, Math.PI * 2); ctx.fill()
      ctx.save(); ctx.translate(0, -10 + bob * 0.5)
      ctx.fillStyle = ch.hairBack; ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffe5d9'; ctx.beginPath(); ctx.arc(0, 2, 11.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(246, 148, 178, 0.36)'; ctx.beginPath(); ctx.ellipse(-5.5, 4.8, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.ellipse(5.5, 4.8, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill()
      var blink = (elapsed % 3.6) > 3.46
      if (hurtTimer > 0) {
        ctx.strokeStyle = '#3b2434'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-3, 3); ctx.lineTo(-6, 5); ctx.moveTo(6, 1); ctx.lineTo(3, 3); ctx.lineTo(6, 5); ctx.stroke()
      } else if (blink) {
        ctx.strokeStyle = '#3b2434'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-2.5, 3); ctx.moveTo(2.5, 3); ctx.lineTo(6, 3); ctx.stroke()
      } else {
        ctx.fillStyle = ch.eyeColor; ctx.beginPath(); ctx.ellipse(-4.2, 2.4, 2.1, 2.7, 0, 0, Math.PI * 2); ctx.ellipse(4.2, 2.4, 2.1, 2.7, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-4.7, 1.4, 0.9, 0, Math.PI * 2); ctx.arc(3.7, 1.4, 0.9, 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = ch.hairMain
      ctx.beginPath(); ctx.arc(0, -1.5, 13.6, Math.PI * 0.92, Math.PI * 2.08); ctx.lineTo(13, 5); ctx.quadraticCurveTo(9, 1, 7, -2); ctx.lineTo(3, 1.5); ctx.lineTo(0, -2.5); ctx.lineTo(-3.5, 1.5); ctx.lineTo(-7.5, -2); ctx.quadraticCurveTo(-9.5, 1.5, -13, 5); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -3, 9.5, Math.PI * 1.18, Math.PI * 1.78); ctx.stroke()
      if (charId === 'anon') { ctx.strokeStyle = '#f8e2a8'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(6.5 * facing, -5.5); ctx.lineTo(10.5 * facing, -3.5); ctx.stroke() }
      else if (charId === 'sakiko') { ctx.fillStyle = '#203266'; ctx.beginPath(); ctx.arc(-11, -3, 3.2, 0, Math.PI * 2); ctx.arc(11, -3, 3.2, 0, Math.PI * 2); ctx.fill() }
      ctx.restore()
      ctx.save()
      var swing = atkAnim > 0 ? (atkAnim / 0.2 - 0.5) * (charId === 'anon' ? 2.2 : 0.6) : 0
      ctx.rotate(aim + swing); ctx.translate(14, 4)
      if (charId === 'sakiko') {
        ctx.fillStyle = '#dceaff'; ctx.fillRect(-5, -8, 10, 16)
        ctx.fillStyle = '#1d2747'; ctx.fillRect(-2, -6, 5, 2.5); ctx.fillRect(-2, -1, 5, 2.5); ctx.fillRect(-2, 4, 5, 2.5)
      } else {
        ctx.fillStyle = charId === 'anon' ? '#f79ab8' : '#2e4e44'; ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 6.2, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = charId === 'anon' ? '#fff0f6' : '#86d8a8'; ctx.beginPath(); ctx.arc(1.5, 0, 2.5, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = '#d9b59c'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(20, 0); ctx.stroke()
        ctx.fillStyle = ch.accent; ctx.fillRect(19, -2.4, 4.5, 4.8)
      }
      ctx.restore(); ctx.restore()
    }

    function drawEnemies() {
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i]
        ctx.save(); ctx.translate(e.x, e.y)
        if (e.state === 'telegraph') {
          ctx.save(); ctx.strokeStyle = 'rgba(255, 46, 99, 0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6])
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(e.aimAng) * 230, Math.sin(e.aimAng) * 230); ctx.stroke(); ctx.restore()
        }
        ctx.fillStyle = 'rgba(3, 6, 16, 0.45)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.78, e.r * 0.85, e.r * 0.34, 0, 0, Math.PI * 2); ctx.fill()
        /* 减速寒霜环 */
        if (e.slowTimer > 0) { ctx.strokeStyle = 'rgba(116, 240, 216, 0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 5, 0, Math.PI * 2); ctx.stroke() }
        var hw = e.flash > 0
        if (e.type === 'slime' || e.type === 'mini') {
          var sq = 1 + Math.sin(elapsed * 6 + i) * 0.08; ctx.scale(sq, 2 - sq)
          ctx.fillStyle = hw ? '#ffffff' : (e.type === 'mini' ? '#8c69d4' : '#6f5ca8')
          ctx.beginPath(); ctx.arc(0, 0, e.r, Math.PI, 0); ctx.quadraticCurveTo(e.r, e.r * 0.85, 0, e.r * 0.85); ctx.quadraticCurveTo(-e.r, e.r * 0.85, -e.r, 0); ctx.fill()
          ctx.fillStyle = '#ff6b94'; ctx.beginPath(); ctx.arc(-4.5, -2, 2.2, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.2, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'wisp') {
          ctx.translate(0, Math.sin(elapsed * 4.5 + i) * 4)
          ctx.fillStyle = hw ? '#ffffff' : '#6d397a'; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ff4d84'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 5, elapsed * 2, elapsed * 2 + Math.PI * 1.2); ctx.stroke()
          ctx.fillStyle = '#ffccd8'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'splitter') {
          ctx.fillStyle = hw ? '#ffffff' : '#822b96'; ctx.beginPath()
          for (var s = 0; s < 6; s++) { var a = (Math.PI * 2 * s) / 6 + elapsed; if (s === 0) ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r); else ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r) }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff6ba0'; ctx.lineWidth = 2; ctx.stroke()
        } else if (e.type === 'turret') {
          ctx.fillStyle = hw ? '#ffffff' : '#2c1836'; ctx.fillRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6)
          ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2.5; ctx.strokeRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6)
          ctx.fillStyle = '#ff2e63'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'stalker') {
          ctx.fillStyle = hw ? '#ffffff' : '#3d1c45'; ctx.beginPath(); ctx.moveTo(0, -e.r - 4); ctx.lineTo(e.r, e.r * 0.7); ctx.lineTo(0, e.r * 0.35); ctx.lineTo(-e.r, e.r * 0.7); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2; ctx.stroke()
          ctx.fillStyle = '#ff5988'; ctx.beginPath(); ctx.arc(-4.5, -2, 2.2, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.2, 0, Math.PI * 2); ctx.fill()
        } else {
          var isFinal = e.type === 'boss', aura = ctx.createRadialGradient(0, 0, 8, 0, 0, e.r + 26)
          aura.addColorStop(0, isFinal && e.phase2 ? 'rgba(255, 46, 99, 0.55)' : 'rgba(180, 66, 150, 0.38)'); aura.addColorStop(1, 'rgba(142, 60, 150, 0)')
          ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, e.r + 26, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = hw ? '#ffffff' : (isFinal ? '#2c153b' : '#2a224d'); ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = isFinal && e.phase2 ? '#ff2e63' : '#ff7aa8'; ctx.lineWidth = 3; ctx.stroke()
          ctx.fillStyle = '#f8e2a8'; ctx.beginPath(); ctx.moveTo(-14, -e.r + 4); ctx.lineTo(-8, -e.r - 12); ctx.lineTo(0, -e.r - 2); ctx.lineTo(8, -e.r - 12); ctx.lineTo(14, -e.r + 4); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ff3565'; ctx.beginPath(); ctx.arc(-10, -3, 4, 0, Math.PI * 2); ctx.arc(10, -3, 4, 0, Math.PI * 2); ctx.fill()
        }
        if (e.type !== 'boss' && e.type !== 'midboss' && e.hp < e.maxHp) {
          var bw = 30; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-bw * 0.5, -e.r - 12, bw, 4)
          ctx.fillStyle = '#f6a4be'; ctx.fillRect(-bw * 0.5, -e.r - 12, bw * Math.max(0, e.hp / e.maxHp), 4)
        }
        ctx.restore()
      }
    }

    function drawProjectiles() {
      for (var j = 0; j < projectiles.length; j++) {
        var pr = projectiles[j], ang = Math.atan2(pr.vy, pr.vx)
        if (pr.trail && pr.trail.length > 1) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'
          for (var t = 1; t < pr.trail.length; t++) {
            var frac = t / pr.trail.length
            ctx.strokeStyle = pr.fromPlayer ? pr.color : 'rgba(255, 46, 99, 0.55)'
            ctx.globalAlpha = frac * (pr.fromPlayer ? 0.65 : 0.45)
            ctx.lineWidth = pr.r * frac * (pr.fromPlayer ? 1.15 : 0.75); ctx.lineCap = 'round'
            ctx.beginPath(); ctx.moveTo(pr.trail[t - 1].x, pr.trail[t - 1].y); ctx.lineTo(pr.trail[t].x, pr.trail[t].y); ctx.stroke()
          }
          ctx.restore()
        }
        ctx.save(); ctx.translate(pr.x, pr.y)
        if (!pr.fromPlayer) {
          ctx.rotate(ang)
          if (pr.kind === 'blade') {
            ctx.fillStyle = '#240412'; ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2.6
            ctx.beginPath(); ctx.moveTo(13, 0); ctx.quadraticCurveTo(0, -11, -10, -8); ctx.quadraticCurveTo(-2, 0, -10, 8); ctx.quadraticCurveTo(0, 11, 13, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
          } else {
            ctx.fillStyle = '#1c0410'; ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2.6
            ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(0, -7.5); ctx.lineTo(-10, 0); ctx.lineTo(0, 7.5); ctx.closePath(); ctx.fill(); ctx.stroke()
            ctx.fillStyle = '#ff85a8'; ctx.beginPath(); ctx.arc(2, 0, 2.6, 0, Math.PI * 2); ctx.fill()
          }
        } else if (pr.kind === 'arrow') {
          ctx.rotate(ang); ctx.fillStyle = pr.color
          ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-2, 0); ctx.lineTo(-6, 5.5); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(1, -2.2); ctx.lineTo(1, 2.2); ctx.closePath(); ctx.fill()
        } else if (pr.kind === 'star') {
          ctx.rotate(elapsed * 9); ctx.fillStyle = '#ffe596'; ctx.beginPath()
          for (var k = 0; k < 8; k++) { var r = k % 2 === 0 ? 12 : 4.5, a = (Math.PI * k) / 4; if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
          ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.fillStyle = pr.color; ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♪', 0, 4.5)
        }
        ctx.restore()
      }
    }

    function drawAdditiveVFX() {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      for (var si = 0; si < slashes.length; si++) {
        var s = slashes[si], sa = s.life / s.maxLife, rad = s.reach * (1.08 - sa * 0.14)
        ctx.save(); ctx.translate(s.x, s.y); ctx.lineCap = 'round'
        ctx.strokeStyle = s.color; ctx.globalAlpha = sa * 0.45; ctx.lineWidth = (s.combo === 2 ? 26 : 18) * sa
        ctx.beginPath(); ctx.arc(0, 0, rad, s.ang - s.arcHalf, s.ang + s.arcHalf); ctx.stroke()
        ctx.globalAlpha = sa * 0.9; ctx.lineWidth = (s.combo === 2 ? 10 : 7) * sa
        ctx.beginPath(); ctx.arc(0, 0, rad, s.ang - s.arcHalf, s.ang + s.arcHalf); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = sa * 0.95; ctx.lineWidth = 3 * sa
        ctx.beginPath(); ctx.arc(0, 0, rad + 2, s.ang - s.arcHalf * 0.85, s.ang + s.arcHalf * 0.85); ctx.stroke(); ctx.restore()
      }
      for (var bi = 0; bi < blasts.length; bi++) {
        var b = blasts[bi], ba = b.life / b.maxLife, curR = b.r * (1.08 - ba * 0.35)
        ctx.save(); ctx.translate(b.x, b.y)
        ctx.strokeStyle = b.color; ctx.globalAlpha = ba * 0.88; ctx.lineWidth = 5 * ba
        ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke()
        ctx.globalAlpha = ba * 0.42; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, curR * 0.72, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = b.color; ctx.globalAlpha = ba * 0.22; ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.fill()
        if (b.rune) { ctx.rotate(elapsed * 4); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = ba * 0.55; ctx.lineWidth = 1.6; ctx.strokeRect(-curR * 0.52, -curR * 0.52, curR * 1.04, curR * 1.04) }
        ctx.restore()
      }
      for (var lbi = 0; lbi < bolts.length; lbi++) {
        var bm = bolts[lbi], bma = bm.life / bm.maxLife
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
        ctx.strokeStyle = bm.color; ctx.globalAlpha = bma * 0.65; ctx.lineWidth = bm.width * 2.6 * bma
        ctx.beginPath(); for (var p = 0; p < bm.pts.length; p++) { if (p === 0) ctx.moveTo(bm.pts[p].x, bm.pts[p].y); else ctx.lineTo(bm.pts[p].x, bm.pts[p].y) } ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = bma; ctx.lineWidth = bm.width * 0.75 * bma; ctx.stroke(); ctx.restore()
      }
      for (var spi = 0; spi < sparks.length; spi++) {
        var spk = sparks[spi], spa = spk.life / spk.maxLife
        ctx.strokeStyle = spk.color; ctx.globalAlpha = spa; ctx.lineWidth = 2.2 * spa; ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(spk.x, spk.y); ctx.lineTo(spk.x - spk.vx * 0.04, spk.y - spk.vy * 0.04); ctx.stroke()
      }
      ctx.restore()
    }

    function render() {
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, viewW, viewH)
      var sx = shake > 0 ? (Math.random() - 0.5) * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake : 0
      ctx.translate(offX + sx, offY + sy); ctx.scale(scale, scale)

      drawArena()
      if (slowmoTimer > 0) { ctx.fillStyle = 'rgba(116, 217, 159, 0.1)'; ctx.fillRect(WALL_T, WALL_T, ARENA_W - WALL_T * 2, ARENA_H - WALL_T * 2) }
      /* 场景定制环境飘浮粒子（星庭萤火 / 教堂金尘花瓣 / 天台樱瓣斜雨 / 剧场红金火星 / 星海光尘） */
      var scId = getScene(stageNum).id
      for (var f = 0; f < fireflies.length; f++) {
        var ff = fireflies[f], fa = 0.18 + 0.16 * Math.sin(elapsed * ff.speed + ff.phase)
        if (scId === 'rooftop') {
          var pxR = (ff.x - elapsed * 24 + ARENA_W * 10) % ARENA_W
          var pyR = (ff.y + elapsed * 32) % ARENA_H
          ctx.save(); ctx.translate(pxR, pyR); ctx.rotate(elapsed + ff.phase)
          ctx.fillStyle = 'rgba(255, 188, 214, ' + (fa * 1.4).toFixed(3) + ')'
          ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
        } else if (scId === 'cathedral') {
          var pyC = (ff.y - elapsed * 10 + ARENA_H * 10) % ARENA_H
          ctx.fillStyle = f % 3 === 0 ? ('rgba(248, 214, 130, ' + fa.toFixed(3) + ')') : ('rgba(246, 152, 188, ' + fa.toFixed(3) + ')')
          ctx.beginPath(); ctx.arc(ff.x + Math.sin(elapsed + ff.phase) * 8, pyC, ff.r, 0, Math.PI * 2); ctx.fill()
        } else if (scId === 'opera') {
          var pyO = (ff.y - elapsed * 22 + ARENA_H * 10) % ARENA_H
          ctx.fillStyle = f % 2 === 0 ? ('rgba(255, 198, 118, ' + (fa * 1.2).toFixed(3) + ')') : ('rgba(255, 102, 146, ' + (fa * 1.2).toFixed(3) + ')')
          ctx.beginPath(); ctx.arc(ff.x + Math.sin(elapsed * 2 + ff.phase) * 6, pyO, ff.r * 1.1, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.fillStyle = scId === 'astral' ? ('rgba(156, 228, 255, ' + (fa * 1.3).toFixed(3) + ')') : ('rgba(' + CHARS[selectedCharId].rgb + ',' + fa.toFixed(3) + ')')
          ctx.beginPath(); ctx.arc(ff.x, ff.y + Math.sin(elapsed + ff.phase) * 4, ff.r, 0, Math.PI * 2); ctx.fill()
        }
      }

      /* 替身与幻影 */
      for (var mi = 0; mi < minions.length; mi++) {
        var mn = minions[mi]
        drawChibiHero(player.charId, mn.x, mn.y, 1, elapsed * 14, 0, 0, 0, 0.72, false, false)
      }
      for (var di = 0; di < decoys.length; di++) {
        var dc = decoys[di]
        drawChibiHero('mutsumi', dc.x, dc.y, 1, 0, 0, 0, 0, 0.55, false, false)
        ctx.strokeStyle = '#74f0a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dc.x, dc.y, 22 * (1 - dc.life / dc.maxLife) + 12, 0, Math.PI * 2); ctx.stroke()
      }
      for (var g = 0; g < ghosts.length; g++) {
        var gh = ghosts[g]
        drawChibiHero(player.charId, gh.x, gh.y, gh.facing, 0, player.aim, 0, 0, (gh.life / gh.maxLife) * 0.35, false, false)
      }

      for (var i = 0; i < pickups.length; i++) {
        var pk = pickups[i]; ctx.save(); ctx.translate(pk.x, pk.y + Math.sin(elapsed * 5 + i) * 3)
        ctx.fillStyle = pk.type === 'heart' ? '#ff8bb3' : '#f8e2a8'; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pk.type === 'heart' ? '♥' : '★', 0, 4); ctx.restore()
      }

      drawEnemies()

      if (player) {
        var blinkInv = player.invuln > 0 && Math.floor(elapsed * 20) % 2 === 0
        drawChibiHero(player.charId, player.x, player.y, player.facing, player.walkPhase, player.aim, player.atkAnim, player.hurtTimer, blinkInv ? 0.55 : 1, player.shield > 0, player.energy >= 100)

        if (relicLv('amp_turret') > 0) {
          var ax = player.x + Math.cos(elapsed * 2.4) * 34, ay = player.y + Math.sin(elapsed * 2.4) * 34
          ctx.save(); ctx.translate(ax, ay); ctx.fillStyle = '#1e2c4a'; ctx.strokeStyle = '#77bbdd'; ctx.lineWidth = 2
          ctx.fillRect(-8, -7, 16, 14); ctx.strokeRect(-8, -7, 16, 14)
          ctx.fillStyle = '#a8e6ff'; ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.restore()
        }
        if (relicLv('haruhikage_score') > 0) {
          var orbitSpd = getHiddenArchetypes().summon ? 4.6 : 3.4
          for (var oi = 0; oi < 2; oi++) {
            var oang = elapsed * orbitSpd + oi * Math.PI, ox = player.x + Math.cos(oang) * 54, oy = player.y + Math.sin(oang) * 54
            ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = 'rgba(255, 229, 150, 0.25)'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill()
            ctx.fillStyle = '#ffe596'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♫', 0, 5); ctx.restore()
          }
        }
      }

      drawProjectiles()
      drawAdditiveVFX()

      for (var pi2 = 0; pi2 < particles.length; pi2++) {
        var pt = particles[pi2]; ctx.save(); ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color
        if (pt.note) { ctx.font = 'bold 13px sans-serif'; ctx.fillText(pt.note, pt.x, pt.y) }
        else { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill() }
        ctx.restore()
      }
      for (var fi3 = 0; fi3 < floatTexts.length; fi3++) {
        var ft = floatTexts[fi3]; ctx.save(); ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife)
        ctx.fillStyle = ft.color; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore()
      }
      if (toastTimer > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, toastTimer * 1.6)
        ctx.fillStyle = 'rgba(10, 16, 34, 0.82)'; ctx.fillRect(ARENA_W * 0.5 - 180, ARENA_H * 0.5 - 24, 360, 44)
        ctx.strokeStyle = CHARS[selectedCharId].accent; ctx.strokeRect(ARENA_W * 0.5 - 180, ARENA_H * 0.5 - 24, 360, 44)
        ctx.fillStyle = '#fff5f9'; ctx.font = '700 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(toastText, ARENA_W * 0.5, ARENA_H * 0.5 + 5); ctx.restore()
      }
      ctx.restore()
    }

    /* ---- 构筑与榜单弹窗（不泄露隐藏流派） ---- */
    function openBuildModal() {
      if (!player) return
      var st = getStats()
      elBuildSummary.innerHTML =
        '<span>伤害 ×' + st.dmgMul.toFixed(2) + '</span>' +
        '<span>攻速 ×' + st.atkSpdMul.toFixed(2) + '</span>' +
        '<span>暴击 ' + Math.round(st.critRate * 100) + '%</span>' +
        '<span>移速 ' + Math.round(st.speed) + '</span>'

      elBuildGear.innerHTML = ''
      if (!relics.length) {
        elBuildGear.innerHTML = '<div class="aq-build-gear-box" style="grid-column:1/-1"><strong>尚未装备遗器</strong><small>通关庭院可在三选一中收集最多 6 件遗器，不同遗器之间存在隐藏联动等你探索。</small></div>'
      } else {
        relics.forEach(function (item) {
          var r = findRelic(item.id)
          if (!r) return
          var box = document.createElement('div')
          box.className = 'aq-build-gear-box'
          box.innerHTML = '<strong><span class="aq-build-ico">' + getPixelIcon(r.id) + '</span>' + r.name + (item.lv > 1 ? (' +' + (item.lv - 1)) : '') + '</strong><small>' + r.desc + '</small>'
          elBuildGear.appendChild(box)
        })
      }

      elBuildList.innerHTML = ''
      var keysList = Object.keys(boons)
      if (!keysList.length) elBuildList.innerHTML = '<li class="aq-rank-empty">尚未叠加普通星音祝福</li>'
      else {
        keysList.forEach(function (id) {
          var b = BOONS.find(function (x) { return x.id === id })
          if (!b) return
          var li = document.createElement('li'); li.className = 'aq-build-item'
          li.innerHTML = '<div class="aq-build-item-left"><span class="aq-build-ico">' + getPixelIcon(b.id) + '</span><div><strong>' + b.name + '</strong><small>' + b.desc + '</small></div></div><span>×' + boons[id] + '</span>'
          elBuildList.appendChild(li)
        })
      }
      elBuildModal.hidden = false
    }

    var rankPage = 1, rankTotalPages = 1
    function fetchRank(page) {
      rankPage = Math.max(1, page || 1)
      elRankList.innerHTML = '<li class="aq-rank-empty">正在读取星音榜单…</li>'
      fetch(RANK_API + '/top?page=' + rankPage + '&size=10', { mode: 'cors' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
        .then(function (data) {
          var board = Array.isArray(data.board) ? data.board : []
          var total = typeof data.total === 'number' ? data.total : board.length
          rankTotalPages = Math.max(1, Math.ceil(total / 10))
          elRankPage.textContent = rankPage + ' / ' + rankTotalPages
          elRankPrev.disabled = rankPage <= 1; elRankNext.disabled = rankPage >= rankTotalPages
          if (!board.length) { elRankList.innerHTML = '<li class="aq-rank-empty">榜单暂空</li>'; return }
          elRankList.innerHTML = ''
          var base = (rankPage - 1) * 10
          board.forEach(function (item, idx) {
            var li = document.createElement('li'); li.className = 'aq-rank-row'
            var s1 = document.createElement('span'); s1.className = 'aq-rank-idx'; s1.textContent = '#' + (base + idx + 1)
            var s2 = document.createElement('span'); s2.className = 'aq-rank-name'; s2.textContent = String(item.name || '匿名')
            var s3 = document.createElement('span'); s3.className = 'aq-rank-score'; s3.textContent = String(item.score || 0)
            li.appendChild(s1); li.appendChild(s2); li.appendChild(s3); elRankList.appendChild(li)
          })
        })
        .catch(function () {
          elRankList.innerHTML = '<li class="aq-rank-empty">本地预览或离线状态下无法连接云端榜单，部署线上后自动可用</li>'
          elRankPage.textContent = '1 / 1'; elRankPrev.disabled = true; elRankNext.disabled = true
        })
    }

    function openRankModal() {
      var top = Math.max(score, bestScore)
      try { var sv = localStorage.getItem(NAME_KEY); if (sv && !elNameInput.value) elNameInput.value = sv } catch (e) {}
      elRankMsg.textContent = top < 128 ? ('最高分满 128 即可上传（当前 ' + top + ' 分）') : ('当前可上传最高分：' + top + ' 分')
      elSubmitBtn.disabled = top < 128; elRankModal.hidden = false; fetchRank(1)
    }

    elRankForm.addEventListener('submit', function (e) {
      e.preventDefault()
      var top = Math.max(score, bestScore)
      if (top < 128) return
      var name = (elNameInput.value || '').trim()
      if (!/^[\u4e00-\u9fa5A-Za-z0-9 _-]{1,12}$/.test(name)) { elRankMsg.textContent = '名字需为 1 至 12 位中英文、数字或空格'; return }
      try { localStorage.setItem(NAME_KEY, name) } catch (err) {}
      elSubmitBtn.disabled = true; elRankMsg.textContent = '正在上传…'
      fetch(RANK_API + '/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, score: top }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d } }) })
        .then(function (res) {
          if (!res.ok || !res.data.ok) elRankMsg.textContent = (res.data && res.data.error) || '上传失败'
          else { elRankMsg.textContent = '已收录，当前第 ' + res.data.rank + ' 名（最高 ' + res.data.best + ' 分）'; fetchRank(1) }
        })
        .catch(function () { elRankMsg.textContent = '本地预览受跨域限制，部署线上后可正常上传' })
        .then(function () { elSubmitBtn.disabled = false })
    })

    /* ---- 事件绑定 ---- */
    document.querySelectorAll('.aq-char-card').forEach(function (card) {
      card.addEventListener('click', function () {
        selectedCharId = card.dataset.char
        document.querySelectorAll('.aq-char-card').forEach(function (c) { c.classList.toggle('is-selected', c === card) })
        applyCharTheme(selectedCharId)
        elStartBtn.textContent = '以' + CHARS[selectedCharId].name + '开始演出'
      })
    })
    elUltOrb.addEventListener('click', triggerUlt)
    elStartBtn.addEventListener('click', function () { startNewRun(selectedCharId) })
    elResumeBtn.addEventListener('click', resumeSavedRun)
    elContinueHardBtn.addEventListener('click', function () { elMileOverlay.hidden = true; state = 'playing'; loadStage(11) })
    elAgainBtn.addEventListener('click', function () { elEndOverlay.hidden = true; state = 'title'; refreshResumeButton(); elStartOverlay.hidden = false })
    elRestartBtn.addEventListener('click', function () { state = 'title'; elBossBar.hidden = true; elBoonOverlay.hidden = true; elMileOverlay.hidden = true; elEndOverlay.hidden = true; refreshResumeButton(); elStartOverlay.hidden = false })
    elBuildBtn.addEventListener('click', openBuildModal)
    elRankBtn.addEventListener('click', openRankModal)
    elOpenRankBtn.addEventListener('click', openRankModal)
    elMileRankBtn.addEventListener('click', openRankModal)
    elRankPrev.addEventListener('click', function () { fetchRank(rankPage - 1) })
    elRankNext.addEventListener('click', function () { fetchRank(rankPage + 1) })

    elMuteBtn.setAttribute('aria-pressed', audio.isMuted() ? 'true' : 'false')
    elMuteBtn.textContent = audio.isMuted() ? '静' : '声'
    elMuteBtn.addEventListener('click', function () { var m = audio.toggleMute(); elMuteBtn.setAttribute('aria-pressed', m ? 'true' : 'false'); elMuteBtn.textContent = m ? '静' : '声' })

    document.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { var t = document.getElementById(btn.getAttribute('data-close')); if (t) t.hidden = true })
    })
    ;[elRankModal, elBuildModal].forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.hidden = true }) })

    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return
      keys[e.code] = true
      if (state === 'draft') {
        if (e.key === '1') pickChoice(0)
        else if (e.key === '2') pickChoice(1)
        else if (e.key === '3') pickChoice(2)
        return
      }
      if (!elRankModal.hidden || !elBuildModal.hidden) {
        if (e.code === 'Escape') { elRankModal.hidden = true; elBuildModal.hidden = true }
        return
      }
      if (e.code === 'KeyJ' || e.code === 'Space') { e.preventDefault(); triggerAttack() }
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') { e.preventDefault(); triggerDash() }
      else if (e.code === 'KeyQ' || e.code === 'KeyE') { e.preventDefault(); triggerUlt() }
    })
    window.addEventListener('keyup', function (e) { keys[e.code] = false })

    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return
      var a = toArena(e.clientX, e.clientY); mouseArena.x = a.x; mouseArena.y = a.y; mouseArena.active = true
    })
    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing' || !elRankModal.hidden || !elBuildModal.hidden) return
      if (e.pointerType === 'mouse') {
        var a = toArena(e.clientX, e.clientY); mouseArena.x = a.x; mouseArena.y = a.y; mouseArena.active = true
        if (e.button === 0) triggerAttack()
        else if (e.button === 2) triggerDash()
      }
    })
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault() })

    var joyPointerId = null
    elJoyBase.addEventListener('pointerdown', function (e) { joyPointerId = e.pointerId; elJoyBase.setPointerCapture(e.pointerId) })
    elJoyBase.addEventListener('pointermove', function (e) {
      if (e.pointerId !== joyPointerId) return
      var rect = elJoyBase.getBoundingClientRect()
      var dx = e.clientX - (rect.left + rect.width * 0.5), dy = e.clientY - (rect.top + rect.height * 0.5)
      var maxD = rect.width * 0.36, d = hypot(dx, dy)
      if (d > maxD) { dx = (dx / d) * maxD; dy = (dy / d) * maxD }
      elJoyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'
      joyVec.x = dx / maxD; joyVec.y = dy / maxD; mouseArena.active = false
    })
    function endJoy(e) { if (e.pointerId !== joyPointerId) return; joyPointerId = null; joyVec.x = 0; joyVec.y = 0; elJoyKnob.style.transform = '' }
    elJoyBase.addEventListener('pointerup', endJoy); elJoyBase.addEventListener('pointercancel', endJoy)
    elTouchAtk.addEventListener('pointerdown', function (e) { e.preventDefault(); triggerAttack() })
    elTouchDash.addEventListener('pointerdown', function (e) { e.preventDefault(); triggerDash() })
    elTouchUlt.addEventListener('pointerdown', function (e) { e.preventDefault(); triggerUlt() })

    window.addEventListener('resize', resize)
    resize()
    applyCharTheme('anon')
    renderRelicGrid()
    refreshResumeButton()

    var lastTime = performance.now()
    function loop(now) {
      var dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      if (elBuildModal.hidden && elRankModal.hidden) step(dt)
      render()
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp)
  else initApp()
})()
