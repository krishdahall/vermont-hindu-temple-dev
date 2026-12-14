export type ImpactRow = {day:string;locale:string;action:string;page:string;total:number};
export function summarize(rows:ImpactRow[], today:string, days:number) {
  const trend = Array.from({length:days},(_,i)=>({
    day:new Date(Date.parse(today)+(i-days+1)*86400000).toISOString().slice(0,10),total:0
  }));
  const pages:Record<string,number> = {};
  const actions:Record<string,number> = {};
  let views=0, ne=0, visits=0, clicks=0;
  for (const row of rows) {
    const point = trend.find(p=>p.day===row.day);
    if (!point) continue;
    if (row.action === "view") {
      views+=row.total;
      point.total+=row.total;
      if (row.locale==="ne") ne+=row.total;
      pages[row.page]=(pages[row.page]??0)+row.total;
    } else if (row.action==="session") visits+=row.total;
    else {
      clicks+=row.total;
      actions[row.action]=(actions[row.action]??0)+row.total;
    }
  }
  return {views,ne,visits,clicks,pages,actions,trend};
}
