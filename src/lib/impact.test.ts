import { expect, it } from "vitest";
import { liveSite, publicPath } from "./impact";
import { summarize } from "./impact-summary";

it("restricts telemetry to public routes and production",()=>{
  expect(publicPath("/ne")).toEqual({locale:"ne",page:"home"});
  expect(publicPath("/en/schedule")?.page).toBe("schedule");
  for(const path of ["/admin","/en/donate/success","/en?email=x","/ne/private"]) expect(publicPath(path)).toBeNull();
  const url="https://temple.example";
  expect(liveSite(url,url,"production")).toBe(true);
  expect(liveSite(url,url,"preview")).toBe(false);
  expect(liveSite("https://localhost","https://localhost","production")).toBe(false);
  expect(liveSite("https://preview.example",url,"production")).toBe(false);
});
it("separates views, visits and visit-page clicks across a date boundary",()=>{
  const view={day:"2026-12-31",page:"home",locale:"ne",action:"view",total:3};
  const report=summarize([view,{...view,action:"session",total:2},{...view,action:"visit",total:1},{...view,day:"2026-12-01"}],"2027-01-01",7);
  expect(report).toMatchObject({views:3,ne:3,visits:2,clicks:1,pages:{home:3},actions:{visit:1}});
  expect(report.trend.map(p=>p.total)).toEqual([0,0,0,0,0,3,0]);
});
