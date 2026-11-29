/* Системные уведомления для Android и iOS (Capacitor Local Notifications).
   В браузере этот файл ничего не делает. */
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const LN = C.Plugins && C.Plugins.LocalNotifications;
  if (!LN) return;

  const btn = document.querySelector('#notif');
  if (btn) { btn.hidden = true; btn.style.display = 'none'; }

  let granted = false, timer;

  async function ask() {
    if (granted) return true;
    try {
      const r = await LN.requestPermissions();
      if (r.display !== 'granted') return false;
      granted = true;
    } catch (e) { return false; }
    try { // Android 12+: точные будильники
      const s = await LN.checkExactNotificationSetting();
      if (s.exact_alarm !== 'granted') await LN.changeExactNotificationSetting();
    } catch (e) {}
    return true;
  }

  async function sync() {
    if (!(await ask())) return;
    try {
      const pend = await LN.getPending();
      if (pend.notifications.length)
        await LN.cancel({ notifications: pend.notifications.map(x => ({ id: x.id })) });

      const list = [];
      events.forEach((e, i) => {
        if (e.rem < 0) return;
        const title = ttl(e);
        const body = e.rem
          ? T('remIn').replace('{0}', e.rem).replace('{1}', () => title).replace('{2}', hm(e.start))
          : T('remNow').replace('{0}', () => title);
        e.days.forEach(d => {
          let t = e.start - e.rem, wd = d;
          if (t < 0) { t += 1440; wd = (d + 6) % 7; }
          list.push({
            id: (i + 1) * 10 + d,
            title: T('title'),
            body,
            schedule: {
              on: { weekday: ((wd + 1) % 7) + 1, hour: Math.floor(t / 60), minute: t % 60 },
              repeats: true,
              allowWhileIdle: true
            }
          });
        });
      });
      // iOS хранит не больше 64 запланированных уведомлений
      const max = C.getPlatform() === 'ios' ? 60 : list.length;
      if (list.length) await LN.schedule({ notifications: list.slice(0, max) });
    } catch (err) { console.error(err); }
  }

  window.syncNative = function () { clearTimeout(timer); timer = setTimeout(sync, 400); };
  window.syncNative();
})();
