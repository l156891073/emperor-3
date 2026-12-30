/**
 * Original 4399 《皇帝成长计划2》 960x540 scene backgrounds (from cd_palaceTable)
 * Every palace hall and sub-room uses its real original day/night art by period (0/1=day, 2=evening, 3=night).
 */
const SUB_SCENE_BG = {
  mingtang: "./img/m25/wanguolaichaoUI_mainBg_jpg.webp",
  mingtang_fangke: "./img/m25/wanguolaichaoUI_mainBg_jpg.webp",
  taimiao: "./img/m25/resource_assets_scene_changjing_1_taimiao.jpg.webp",
  qinyinlou: "./img/m25/resource_assets_scene_dongtai_7_1_1.jpg.webp",
  cangshuge: "./img/m25/resource_assets_scene_dongtai_8_1_1.jpg.webp",
  xiwuchang: {
    day: "./img/m25/resource_assets_scene_dongtai_9_1_1.jpg.webp",
    night: "./img/m39/xiwuchang_night.jpg",
  },
  yushanfang: "./img/m25/resource_assets_scene_dongtai_31_1_1.jpg.webp",
  qinglufang: "./img/m25/resource_assets_scene_qinglufang_3.jpg.webp",
  taiyilou: "./img/m25/resource_assets_scene_changjing_ChangJing_100005.jpg.webp",
  zhenbaoge: "./img/m25/resource_assets_scene_changjing_zhenbaoge.jpg.webp",
  hanlin: {
    day: "./img/m25/resource_assets_scene_dongtai_30_1_1.jpg.webp",
    night: "./img/m39/hanlin_night.jpg",
  },
  neiting: {
    day: "./img/m25/resource_assets_scene_dongtai_neiting_1_1.jpg.webp",
    night: "./img/m39/neiting_night.jpg",
  },
  dongchang: "./img/m25/resource_assets_scene_changjing_suicongfu.jpg.webp",
  tianlao: "./img/m25/resource_assets_scene_changjing_45.jpg.webp",
  zongren: "./img/m25/resource_assets_scene_dongtai_113_1_1.jpg.webp",
  liushang: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  ls_shanggongju: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  ls_gongzhengsi: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  ls_shanggongju_gong: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  ls_shangyiju: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  ls_shangshiju: {
    day: "./img/m25/resource_assets_scene_dongtai_liushangju_1_1.jpg.webp",
    night: "./img/m39/liushangju_night.jpg",
  },
  cininggong: {
    day: "./img/m25/resource_assets_scene_dongtai_16_1_1.jpg.webp",
    night: "./img/m39/cininggong_night.jpg",
  },
  cining_xiangqing: {
    day: "./img/m25/resource_assets_scene_dongtai_16_1_1.jpg.webp",
    night: "./img/m39/cininggong_night.jpg",
  },
  jy_chuxiu: {
    day: "./img/m25/resource_assets_scene_dongtai_13_1_1.jpg.webp",
    night: "./img/m39/chuxiuge_night.jpg",
  },
  jy_jingxin: {
    day: "./img/m25/resource_assets_scene_dongtai_6c737_1_1.jpg.webp",
    night: "./img/m39/jingxin_night.jpg",
  },
  chuxiuge: {
    day: "./img/m25/resource_assets_scene_dongtai_13_1_1.jpg.webp",
    night: "./img/m39/chuxiuge_night.jpg",
  },
  jingxin: {
    day: "./img/m25/resource_assets_scene_dongtai_6c737_1_1.jpg.webp",
    night: "./img/m39/jingxin_night.jpg",
  },
  lihua: {
    day: "./img/m25/resource_assets_scene_dongtai_60_1_1.jpg.webp",
    night: "./img/m39/lihuayuan_night.jpg",
  },
  yipin: "./img/m25/resource_assets_scene_dongtai_32_1_1.jpg.webp",
  zhonghuagong: {
    day: "./img/m39/zhonghuagong_day.jpg",
    night: "./img/m39/zhonghuagong_night.jpg",
  },
  chonghua: {
    day: "./img/m39/zhonghuagong_day.jpg",
    night: "./img/m39/zhonghuagong_night.jpg",
  },
  yuhuayuan: "./img/m25/scenes/yuhuayuan.webp",
  dongshi: {
    day: "./img/m25/scenes/yanjing_day.webp",
    night: "./img/m25/scenes/dongshi_night.webp",
  },
  xishi: {
    day: "./img/m25/scenes/xishi.webp",
    night: "./img/m25/scenes/xishi_night.webp",
  },
  yiguan: {
    day: "./img/m25/scenes/yiguan.webp",
    night: "./img/m25/scenes/yiguan_night.webp",
  },
  sizhenju: {
    day: "./img/m25/scenes/sizhenju.webp",
    night: "./img/m25/scenes/sizhenju_night.webp",
  },
  yushoushe: {
    day: "./img/m25/scenes/sizhenju.webp",
    night: "./img/m25/scenes/sizhenju_night.webp",
  },
  yanjing_shenye: "./img/m25/scenes/yanjing_shenye.webp",
  huangjuesi: "./img/m25/scenes/huangjuesi.webp",
  keju: "./img/m25/scenes/zijincheng_keju.webp",
};

const PLACE_BG = {
  main: {
    day: "./img/m25/resource_assets_scene_dongtai_0_1_1.jpg.webp",
    night: "./img/m39/main_night.jpg",
  },
  yangxin: "./img/m25/resource_assets_scene_dongtai_1_1_1.jpg.webp",
  zichen: "./img/m25/resource_assets_scene_dongtai_2_1_1.jpg.webp",
  xidian: "./img/m25/resource_assets_scene_dongtai_3_1_1.jpg.webp",
  dongdian: "./img/m25/resource_assets_scene_dongtai_4_1_1.jpg.webp",
  capital: {
    day: "./img/m25/scenes/yanjing_day.webp",
    night: "./img/m25/scenes/yanjing_shenye.webp",
  },
  xuanzheng: "./img/m39/shangchao_new.jpg",
  jinyuan: {
    day: "./img/m39/jinyuan_day.jpg",
    night: "./img/m39/jinyuan_night.jpg",
  },
};

export function renderSceneSvg(place, timeSlot = 0, hallSub = "") {
  const isNight = Number(timeSlot) === 3;
  const isEvening = Number(timeSlot) === 2;
  const entry = (hallSub && SUB_SCENE_BG[hallSub]) || PLACE_BG[place] || "./img/palace_dawn.webp";
  let src;
  let hasDedicatedNight = false;
  if (typeof entry === "object" && entry !== null) {
    src = isNight ? (entry.night || entry.day) : entry.day;
    hasDedicatedNight = Boolean(entry.night);
  } else {
    src = entry;
  }
  let filter = "";
  if (isNight && !hasDedicatedNight) {
    filter = "filter:brightness(0.56) contrast(1.12) saturate(0.82) hue-rotate(-14deg);";
  } else if (isEvening && !hasDedicatedNight) {
    filter = "filter:brightness(0.85) sepia(0.14);";
  }
  return `<img class="scene-svg" src="${src}" alt="" style="object-fit:cover;${filter}" />`;
}
