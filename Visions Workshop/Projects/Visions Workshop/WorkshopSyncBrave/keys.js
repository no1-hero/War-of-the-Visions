const LOCAL_ORIGIN='http://127.0.0.1:4200';
const origins=['https://visions-workshop.compassionatebush5.chatgpt.site',LOCAL_ORIGIN];
const SYNC_KEY='workshopSync:'+LOCAL_ORIGIN;
const HEALTH_KEY=SYNC_KEY+':health';
const allowed=k=>typeof k==='string'&&/^(?:visions-workshop:|visions-workshop\.(?:entries|formation-picker-filters)\.v1$|workshop\.truststones\.presets\.v1$|workshop\.calculator\.inputs\.v1)/.test(k);