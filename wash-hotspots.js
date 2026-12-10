/* Fiji WASH assessment and Activity Diary linkage. No source records are bundled. */
(() => {
  "use strict";
  const normalize = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const clean = value => String(value ?? "").trim();
  const SITE_FIELD = "Community/School/ Health Facility Name (if Applicable)";
  const NAME_HEADERS = ["Community/School/HCF"];
  const REQUIRED = [...NAME_HEADERS,"Priority","Division","Province","Tikina","List of AssessmentType values"];
  const TYPES = {
    community:["Community / village","●"], school:["School","S"], health:["Health facility","+"], household:["Household assessments","H"]
  };
  const PRIORITY = {urgent:3,high:2,verify:1};
  const PRIORITY_DEFINITION = {
    urgent:"No water reported, with borehole or rainwater dependence.",
    high:"Borehole or rainwater dependence and reported water stress.",
    verify:"Water stress is reported, but borehole or rainwater dependence is not established."
  };
  const byName = (a,b) => a.localeCompare(b,undefined,{numeric:true});
  const values = array => [...new Set(array.filter(Boolean))].sort(byName);
  const get = (row, ...aliases) => {
    const allowed = aliases.map(normalize);
    for (const [key,value] of Object.entries(row)) if (allowed.includes(normalize(key)) && clean(value)) return clean(value);
    return "";
  };
  const label = priority => priority ? priority[0].toUpperCase()+priority.slice(1) : "Not specified";
  const keyOf = s => [s.division,s.province,s.tikina].map(normalize).join("|");
  const number = v => clean(v) === "" ? NaN : Number(v);
  const coord = row => {
    const lat = number(get(row,"Latitude","Lat")), raw = number(get(row,"Longitude","Lon","Lng"));
    const lon = raw < 0 ? raw+360 : raw;
    return lat >= -22 && lat <= -11 && lon >= 172 && lon <= 185 ? [lat,lon] : null;
  };
  const approved = row => /^(yes|true|approved)$/.test(normalize(get(row,"Publish exact point","Public Map Approved","Approved for Public Map")));
  const areaLabel = s => [s.division,s.province,s.tikina].filter(Boolean).join(" · ") || "Admin area not recorded";
  const prioritized = s => PRIORITY[s.priority] >= PRIORITY.high;
  const siteNameKey = (name,type) => type === "community" ? normalize(name).replace(/ (?:village|community)$/,"") : normalize(name);
  const statusKey = value => normalize(value);
  const activityStatus = value => {
    const s = statusKey(value);
    return /^(?:planned|not started)$/.test(s) ? "planned" :
      /^(?:ongoing|on going|in progress|completed|complete)$/.test(s) ? "reported" : "other";
  };
  function assessmentType(value, name) {
    const src = normalize(value), n = normalize(name);
    const out = [];
    if (/\b(?:school|kindergarten)\b/.test(src)) out.push("school");
    if (/\b(?:hcf|health facility|health centre|health center|clinic|hospital|nursing station)\b/.test(src)) out.push("health");
    if (/\bhouseholds?\b/.test(src)) out.push("household");
    if (!out.includes("school") && !out.includes("health")) {
      if (/\b(?:primary school|secondary school|kindergarten|college|school)\b/.test(n) && !out.includes("household")) out.push("school");
      else if (/\b(?:health cent(?:re|er)|nursing station|hospital|clinic|health facility)\b/.test(n) && !out.includes("household")) out.push("health");
      else if (!out.includes("household") || /\b(?:community source)\b/.test(src)) out.push("community");
    }
    return values(out);
  }
  const assessmentLabels = str => values(clean(str).split(/[,;\n]+/).map(clean));
  function sourceKey(str) {
    const key=normalize(str);
    if (/\b(?:priority locations|prirotity locations|hotspots)\b/.test(key)) return "hotspots";
    if (/\b(?:waf|2022)\b/.test(key)) return "waf";
    if (/\b(?:kii|key informant)\b/.test(key)) return "kii";
    if (/\bschools?\b/.test(key)) return "school";
    if (/\b(?:households?)\b/.test(key)) return "household";
    if (/\b(?:hcf|health care|healthcare|health facilit(?:y|ies))\b/.test(key)) return "health";
    if (/\b(?:community source|community water source|community water sources)\b/.test(key)) return "community";
    return key;
  }
  function sourceLinks(rows, safeUrl) {
    const map = new Map();
    for (const row of rows) {
      const name=get(row,"Assessments"), href=safeUrl(get(row,"Link"));
      if (name && href) map.set(normalize(name),{name,href,key:sourceKey(name)});
    }
    return [...map.values()];
  }
  const grid = point => point.map(n=>Math.round(n*10)/10);
  function householdGrid(points) {
    const cells = new Map();
    for (const {point,priority} of points) {
      if (!point) continue;
      const cell=grid(point), key=cell.join(",");
      if(!cells.has(key)) cells.set(key,{cell,sets:{all:new Set(),urgent:new Set(),high:new Set(),verify:new Set()},counts:{all:0,urgent:0,high:0,verify:0}});
      const {sets,counts}=cells.get(key);
      for (const band of ["all",priority]) { sets[band].add(point.join(",")); counts[band]++; }
    }
    const out={all:[],urgent:[],high:[],verify:[]};
    for (const {cell,sets,counts} of cells.values()) for (const band of Object.keys(out)) {
      if(sets[band].size>=5) out[band].push({pin:cell,count:counts[band]});
    }
    return out;
  }
  function householdPlacements(site, band="all") {
    if(site.householdExact) return site.householdExact[band] || [];
    return (site.householdGrid[band] || []).map(item=>({...item,kind:"gps"}));
  }
  function restrictedHouseholdClusters(site,priority) {
    const clusters=new Map();
    for(const point of site.householdExact?.[priority]||[]) {
      const pin=grid(point.pin), key=pin.join(",");
      if(!clusters.has(key)) clusters.set(key,{pin,kind:"restricted-cluster",count:0,points:[]});
      const cluster=clusters.get(key);
      cluster.points.push(point); cluster.count+=point.count;
    }
    return [...clusters.values()];
  }
  function markerGroups(sites) {
    const groups=new Map();
    for(const site of sites) {
      if(!site.pin) continue;
      const placements = site.type==="household" ?
        (site.householdBand?[site.householdBand]:Object.keys(PRIORITY)).flatMap(priority=>(site.householdExact ? restrictedHouseholdClusters(site,priority) : householdPlacements(site,priority)).map(p=>({...p,priority}))) :
        [{pin:site.pin,kind:"site",count:1,priority:site.priority}];
      for(const {pin,kind,count,priority,points} of placements) {
        const id=[pin.join(","),site.type,kind,priority,site.type==="household"?keyOf(site):""].join("|");
        if(!groups.has(id)) groups.set(id,{id,pin,type:site.type,kind,priority,sites:[],count:0,...(points?{points}:{})});
        const group=groups.get(id);
        group.sites.push({site,count}); group.count+=count;
      }
    }
    return groups;
  }
  function markerRows(group,siteId) {
    return group.sites.filter(({site})=>!siteId||site.id===siteId).map(({site,count})=>site.type!=="household"?site:{
      ...site,records:count,priority:group.priority,priorityRecords:group.priority==="verify"?0:count,
      precision:group.kind==="restricted-cluster"?"Recorded household GPS available":"Approximate GPS area",
      markerScoped:true
    });
  }
  function restrictMarkers(groups, siteId, groupId) {
    if(!siteId) return groups;
    return new Map([...groups].flatMap(([id,g])=>{
      if(groupId&&id!==groupId)return [];
      const sites=g.sites.filter(({site})=>site.id===siteId);
      return sites.length?[[id,{...g,sites,count:sites.reduce((sum,item)=>sum+item.count,0)}]]:[];
    }));
  }
  function clusterAssessmentRows(group) {
    return (group?.points||[]).flatMap(({pin,assessments})=>(assessments||[]).map(assessment=>({...assessment,pin})));
  }
  function exactPlacements(points) {
    const bands={all:new Map(),urgent:new Map(),high:new Map(),verify:new Map()};
    for(const {point,priority,assessment} of points) {
      if(!point) continue;
      for(const band of ["all",priority]) {
        const key=point.join(","), cells=bands[band], current=cells.get(key);
        if(current) {current.count++;if(assessment)current.assessments.push(assessment);}
        else cells.set(key,{pin:point,count:1,kind:"exact",assessments:assessment?[assessment]:[]});
      }
    }
    return Object.fromEntries(Object.entries(bands).map(([band,cells])=>[band,[...cells.values()]]));
  }
  function restrictedFeed(value, location) {
    if(!clean(value)) return "";
    try {
      const url=new URL(value,location.href);
      if(url.origin!==location.origin || url.protocol!=="https:" || /(?:^|\.)github\.io$/i.test(url.hostname) || url.username || url.password) return "";
      return url.href;
    } catch { return ""; }
  }
  const householdPrecision = (site,band="all") => site.householdExact ?
    (site.householdExact[band].length?"Recorded household GPS":"No usable GPS") :
    ((band==="all"?Object.keys(PRIORITY).some(p=>site.householdGrid[p].length):site.householdGrid[band].length)?"Approximate GPS area":"No public pin");
  function build(rows, diary, exactHouseholds=false) {
    const grouped = new Map();
    let validRows = 0;
    for (const row of rows) {
      const country = get(row,"Country");
      if (country && normalize(country) !== "fiji") continue;
      const name = get(row,...NAME_HEADERS), priority = normalize(get(row,"Priority"));
      if (!PRIORITY[priority]) continue;
      const area = {division:get(row,"Division","Admin 1"),province:get(row,"Province","Admin 2"),tikina:get(row,"Tikina","Admin 3")};
      const src = get(row,"List of AssessmentType values","AssessmentType","Assessment Type");
      const siteId = get(row,"Site ID","Facility ID","Location ID");
      const types=assessmentType(src,name).filter(type=>type==="household"||normalize(name));
      if(!types.length) continue;
      validRows++;
      for (const type of types) {
        const nameKey = siteNameKey(name,type);
        const id = [keyOf(area),type,type === "household" ? "" : normalize(siteId)||nameKey].join("|");
        if (!grouped.has(id)) grouped.set(id,{...area,id,type,name:type==="household" ? "Household assessments" : name,priority,siteIds:new Set(),names:new Set(),points:[],findings:new Map(),sources:new Set(),activities:[],records:0,priorityRecords:0,byPriority:{}});
        const site = grouped.get(id);
        if (PRIORITY[priority] > PRIORITY[site.priority]) site.priority = priority;
        site.records++;
        site.byPriority[priority]=(site.byPriority[priority]||0)+1;
        if (PRIORITY[priority] >= PRIORITY.high) site.priorityRecords++;
        const sources=assessmentLabels(src);
        for (const source of sources) site.sources.add(source);
        if (type === "household") {
          site.points.push({point:coord(row),priority,...(exactHouseholds?{assessment:{
            key:validRows,type:src||"Household",priority,
            findings:get(row,"Survey findings","Assessment findings")
          }}:{})});
          continue;
        }
        site.names.add(normalize(name));
        site.names.add(nameKey);
        if (siteId) site.siteIds.add(normalize(siteId));
        const point = types.includes("household") ? null : coord(row);
        if (point) site.points.push({point,approved:approved(row)});
        const finding = get(row,"Survey findings","Assessment findings");
        if (finding && !types.includes("household")) {
          if (!site.findings.has(finding)) site.findings.set(finding,new Set());
          for (const source of sources) site.findings.get(finding).add(source);
        }
      }
    }
    const sites = [...grouped.values()].sort((a,b)=>PRIORITY[b.priority]-PRIORITY[a.priority]||byName(a.name,b.name));
    for (const site of sites) {
      if (site.type === "household") {
        if(exactHouseholds) site.householdExact=exactPlacements(site.points);
        else site.householdGrid=householdGrid(site.points);
        site.pin=Object.keys(PRIORITY).flatMap(p=>householdPlacements(site,p))[0]?.pin || null;
        site.precision=householdPrecision(site);
        delete site.points;
        continue;
      }
      const exact = new Map(site.points.filter(p=>p.approved).map(p=>[p.point.join(","),p.point]));
      const cells = new Map(site.points.map(({point})=>{
        const cell = grid(point);
        return [cell.join(","),cell];
      }));
      site.pin = exact.size===1 ? [...exact.values()][0] : cells.size===1 ? [...cells.values()][0] : null;
      site.precision = exact.size === 1 ? "Approved exact point" : site.pin ? "Approximate area · ~11 km grid" : site.points.length ? "Conflicting coordinates" : "Coordinates missing";
      delete site.points;
    }
    const index = new Map(), ids = new Map(), needsReview = [];
    for (const site of sites) {
      for (const name of site.names) { if(!index.has(name)) index.set(name,new Set()); index.get(name).add(site); }
      for (const id of site.siteIds) { if(!ids.has(id)) ids.set(id,new Set()); ids.get(id).add(site); }
    }
    let named = 0;
    for (const row of diary) {
      if (normalize(row["Country*"]) !== "fiji") continue;
      const name = normalize(row[SITE_FIELD]), id = normalize(row["Site ID"]);
      if ((!name || /^(?:n a|na|not applicable|none|unknown|tbc|tbd)$/.test(name)) && !id) continue;
      named++;
      const geo = [row["Admin 1"],row["Admin 2"],row["Admin 3"],row["Location / Admin Area"]].map(normalize).filter(Boolean);
      const contains = part => geo.some(a => (" "+a+" ").includes(" "+part+" "));
      const byId = id ? [...(ids.get(id)||[])] : null;
      const sameName = [...new Set([...(index.get(name)||[]),...(index.get(siteNameKey(name,"community"))||[])])];
      const bestDepth = site => [site.tikina,site.province,site.division].map(normalize).findIndex(part=>part && contains(part));
      const compatible = site => [["Admin 1",site.division],["Admin 2",site.province],["Admin 3",site.tikina]].every(([field,value])=>{
        const a=normalize(row[field]), b=normalize(value);
        return !a || !b || a===b || (" "+a+" ").includes(" "+b+" ") || (" "+b+" ").includes(" "+a+" ");
      });
      let matches = byId || sameName;
      if (!byId && matches.length>1) {
        const supported = matches.filter(site=>bestDepth(site)>=0);
        if (supported.length) {
          const depth = Math.min(...supported.map(bestDepth));
          matches=supported.filter(site=>bestDepth(site)===depth);
        }
      }
      matches=matches.filter(compatible);
      if (matches.length===1) matches[0].activities.push(row);
      else needsReview.push({row,reason:matches.length>1 ? "Ambiguous site match" : id ? "Site ID could not be confirmed" : sameName.length ? "Admin area could not be confirmed" : "Site name not in the assessment"});
    }
    for (const site of sites) site.activities.sort((a,b)=>clean(b["Activity Date*"]).localeCompare(clean(a["Activity Date*"])));
    return {sites,named,needsReview,validRows};
  }

  function priorityTotals(sites) {
    const totals=Object.fromEntries(Object.keys(TYPES).map(type=>[type,{urgent:0,high:0,verify:0}]));
    for(const site of sites) {
      if(site.type==="household") {
        for(const priority of Object.keys(PRIORITY)) totals.household[priority] += site.householdBand && site.householdBand!==priority ? 0 : (site.byPriority[priority]||0);
      } else {
        totals[site.type][site.priority]++;
      }
    }
    return totals;
  }
  function kpis(sites) {
    const p = sites.filter(prioritized);
    return {
      community:p.filter(s=>s.type==="community").length, school:p.filter(s=>s.type==="school").length,
      health:p.filter(s=>s.type==="health").length,
      household:p.filter(s=>s.type==="household").reduce((sum,s)=>sum+s.priorityRecords,0),
      verify:sites.filter(s=>s.priority==="verify").length
    };
  }

  function mount(api) {
    const esc = api.escape, fmt = new Intl.NumberFormat("en");
    const exactFeed = restrictedFeed(api.settings.restrictedHouseholdDataUrl,window.location);
    let rows = [], state = "loading", everLoaded = false, request, model, currentDiary;
    let reportedSources = [], sourceState = "loading";
    const views = [init("wash-hotspots",true)];
    const active = view => api.get(view.hot ? "view-hotspots" : "view-map").classList.contains("active") && !view.root.hidden;
    const matchLabel = site => site.type==="household" ? "Aggregated assessment records" :
      site.activities.some(a=>activityStatus(a["Implementation Status*"])==="reported") ? "Ongoing or completed reported" :
      site.activities.some(a=>activityStatus(a["Implementation Status*"])==="planned") ? "Planned activity reported" :
      site.activities.length ? "Other status reported" : !api.diaryReady() ? "Activity Diary unavailable" : "No matched diary update";
    function init(id,hot) {
      const root = api.get(id);
      const search = () => '<label class="wash-search">Find an assessed site<input data-wash="query" type="search" placeholder="Search site or area"></label>';
      const select = (key,label) => `<label>${label}<select data-wash="${key}"></select></label>`;
      root.innerHTML = `<div class="wash-connection" role="status"></div>
        <p class="wash-scope">Source: <strong>WASH El Nino Assessments(Household, Community water sources, KII, School, HCF), WAF 2022 Water sources assessment</strong></p>
        <details class="wash-scope wash-assessment-links"><summary>Assessment report links</summary><div></div></details>
        ${hot ? '<div class="wash-kpis" aria-label="Priority locations in the selected area"></div>' : '<p class="wash-scope">Fiji only · Assessment sites appear even without a matched Activity Diary entry. Only linked diary entries appear in site details.</p>'}
        <div class="wash-filters">${select("division","Division (Admin 1)")}${select("province","Province (Admin 2)")}${select("tikina","Tikina (Admin 3)")}${select("type","Site type")}${select("priority","Assessment priority")}${select("sector","Diary sector")}${select("status","Diary status")}${hot ? select("followup","Follow-up") : ""}${search()}</div>
        <div class="wash-layout"><section class="wash-map-panel"><div class="wash-canvas" aria-label="Fiji assessment and activity site map"></div>
        <div class="wash-legend">${Object.entries(TYPES).map(([type,[name,symbol]])=>`<span><i class="wash-pin wash-${type}" aria-hidden="true">${symbol}</i>${name}</span>`).join("")}</div>
        <dl class="wash-priority-definitions" aria-label="Assessment priority">${Object.keys(PRIORITY).map(p=>`<div><dt><i class="wash-priority-dot wash-marker-${p}" aria-hidden="true"></i>${label(p)}</dt><dd>${PRIORITY_DEFINITION[p]}</dd></div>`).join("")}</dl>
        <p class="wash-caption">${exactFeed?"Select a household cluster to zoom in to its recorded GPS points. Records without usable GPS remain in the register.":"Household pins show approximate GPS grid cells, grouped separately by area and priority. Individual GPS points are available only on the restricted map."} Select a marker to filter the register.</p></section>
        <aside class="wash-sidebar">
          <section class="wash-detail" aria-live="polite"></section>
          <section class="wash-priority-chart" aria-label="WASH assessments by priority"></section>
        </aside></div>
        <section class="wash-registry"><div class="wash-section-head"><div><p class="section-kicker">ASSESSMENT REGISTER</p><h3>Priority locations and follow-up</h3></div><span class="wash-count" aria-live="polite"></span></div><div class="wash-marker-filter" hidden></div><div class="wash-list"></div><div class="wash-pager"></div><div class="wash-household-register" hidden></div>
        ${hot ? '<details class="wash-review"><summary>Diary links needing review <span></span></summary><div></div></details>' : ''}
        </section>`;
      const view = {root,hot,page:0,selected:"",markerSelection:null,camera:""};
      root.addEventListener("change",e=>{
        const key=e.target.dataset.wash;
        if (!key) return;
        if (key==="division") { control(view,"province").value=""; control(view,"tikina").value=""; }
        if (key==="province") control(view,"tikina").value="";
        view.markerSelection=null; view.tableSite=""; view.gpsPoint=null; view.page=0; update(view);
      });
      root.addEventListener("input",e=>{if(e.target.dataset.wash==="query"){view.markerSelection=null;view.tableSite="";view.gpsPoint=null;view.page=0;update(view);}});
      root.addEventListener("click",e=>{
        const target=e.target.closest("[data-wash-site],[data-wash-page],[data-wash-open],[data-wash-clear-marker],[data-wash-collapse-gps],[data-wash-expand-gps],[data-wash-point],[data-wash-clear-point]");
        if (!target) return;
        if(target.hasAttribute("data-wash-collapse-gps") || target.hasAttribute("data-wash-expand-gps")) {
          if(view.markerSelection) { view.markerSelection.expanded=target.hasAttribute("data-wash-expand-gps");view.gpsPoint=null;update(view); }
          return;
        }
        if(target.hasAttribute("data-wash-point") || target.hasAttribute("data-wash-clear-point")) {
          if(exactFeed&&view.markerSelection) {
            view.gpsPoint=target.hasAttribute("data-wash-point")?target.dataset.washPoint:null;
            view.markerSelection.expanded=true; update(view);
            if(view.gpsPoint) {
              const selected=view.gpsMarkers?.get(view.gpsPoint);
              if(selected){view.map.setView(selected.getLatLng(),17,{animate:false});selected.openPopup();}
              view.root.querySelector(".wash-canvas").scrollIntoView({block:"nearest"});
            }
          }
          return;
        }
        if (target.hasAttribute("data-wash-clear-marker")) { view.markerSelection=null; view.tableSite=""; view.gpsPoint=null;view.page=0; view.map?.closePopup(); update(view); view.root.querySelector(".wash-registry").scrollIntoView({block:"nearest"}); }
        if (target.hasAttribute("data-wash-site")) {
          view.selected=target.dataset.washSite;
          view.tableSite=view.selected;view.gpsPoint=null;view.page=0;
          if(target.dataset.washMarker) { view.markerSelection={...view.markerSelection,key:target.dataset.washMarker,siteId:view.selected}; view.page=0; }
          update(view); view.root.querySelector(target.dataset.washMarker?".wash-registry":".wash-canvas").scrollIntoView({block:"nearest"});
        }
        if (target.hasAttribute("data-wash-page")) { view.page+=Number(target.dataset.washPage); update(view); view.root.querySelector(".wash-registry").scrollIntoView({block:"nearest"}); }
        if (target.hasAttribute("data-wash-open")) {
          const hotspot=views[0]; hotspot.root.querySelectorAll("[data-wash]").forEach(input=>input.value="");
          hotspot.markerSelection=null; hotspot.tableSite="";hotspot.gpsPoint=null;hotspot.selected=target.dataset.washOpen; hotspot.page=0; api.openHotspots();
        }
      });
      return view;
    }
    function control(view,key) { return view.root.querySelector(`[data-wash="${key}"]`); }
    function options(view,key,all,items) {
      const select=control(view,key), prev=select.value;
      const list=items.map(x=>Array.isArray(x)?x:[x,x]);
      const html=`<option value="">${all}</option>`+list.map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join("");
      if(select.innerHTML!==html) select.innerHTML=html;
      select.value=list.some(([v])=>v===prev)?prev:"";
    }
    function diaryFilters(view,activity) {
      return (!control(view,"sector").value || control(view,"sector").value===activity["UNICEF Unit*"]) &&
        (!control(view,"status").value || control(view,"status").value===activity["Implementation Status*"]);
    }
    function renderPriorityChart(view,sites,geography) {
      const root=view.root.querySelector(".wash-priority-chart");
      const priorities=Object.keys(PRIORITY);
      const names={community:"Communities / villages",school:"Schools",health:"Health facilities (HCF)",household:"Household assessments"};
      const rows=Object.entries(priorityTotals(sites)).map(([type,counts])=>({name:names[type],counts,total:priorities.reduce((n,p)=>n+counts[p],0)}));
      const maximum=Math.max(0,...rows.map(row=>row.total));
      const magnitude=10**Math.floor(Math.log10(Math.max(1,maximum/4)));
      const step=[1,2,2.5,5,10].map(n=>Math.ceil(n*magnitude)).find(n=>n>=maximum/4)||1;
      const scale=4*step;
      const legend=`<div class="wash-chart-legend" aria-label="Priority colors">${priorities.map(p=>`<span><i class="wash-priority-dot wash-marker-${p}" aria-hidden="true"></i>${label(p)}</span>`).join("")}</div>`;
      root.innerHTML=`<p class="section-kicker">GEOGRAPHIC BREAKDOWN</p><h3>WASH assessments by priority</h3>
        <p class="wash-chart-area">${esc(geography)}</p>
        ${!everLoaded?`<p>${state==="error"?"Assessment data is unavailable.":"Loading WASH assessments…"}</p>`:`${legend}
        ${maximum?"":"<p>No assessments match the current filters.</p>"}
        <div class="wash-chart-bars" aria-label="Counts by assessment type and priority">
        ${rows.map(({name,counts,total})=>`<div class="wash-chart-row">
          <div class="wash-chart-label"><strong>${name}</strong><b>${fmt.format(total)}</b></div>
          <div class="wash-chart-track" aria-hidden="true">${priorities.map(p=>counts[p]?`<span class="wash-marker-${p}" style="width:${counts[p]/scale*100}%"></span>`:"").join("")}</div>
          <div class="wash-chart-counts">${priorities.map(p=>`<span>${label(p)} <b>${fmt.format(counts[p])}</b></span>`).join("")}</div>
        </div>`).join("")}
        <div class="wash-chart-axis" aria-hidden="true">${Array.from({length:5},(_,i)=>`<span>${fmt.format(i*step)}</span>`).join("")}</div></div>`}
        <p class="wash-chart-note">Communities, schools and HCF are counted as sites; households as assessment records. Uses the filters above, not the selected map marker.</p>`;
    }
    function rowButtons(entries,key) {
      return entries.map(({site:s,count})=>`<li><button type="button" class="wash-site-pick" data-wash-site="${esc(s.id)}" data-wash-marker="${esc(key)}">${esc(s.type==="household"?areaLabel(s):s.name)}</button> <small>${esc(s.type==="household"?fmt.format(count)+" in this marker":areaLabel(s))}</small></li>`).join("");
    }
    function markers(view,groups) {
      const canvas=view.root.querySelector(".wash-canvas");
      if (!window.L) {canvas.textContent="Map unavailable. Browse the assessment register below."; return;}
      const L=window.L;
      if (!view.map) {
        view.map=L.map(canvas,{scrollWheelZoom:false}).setView([-17.6,178.25],7);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19}).addTo(view.map);
        view.layer=L.layerGroup().addTo(view.map);
        if(exactFeed) view.gpsLayer=L.layerGroup().addTo(view.map);
        if (typeof ResizeObserver !== "undefined") new ResizeObserver(()=>view.map.invalidateSize({pan:false})).observe(canvas);
      }
      view.map.invalidateSize({pan:false});
      const signature=JSON.stringify([...groups].map(([k,g])=>[k,g.count,g.sites.map(({site:s,count})=>[s.id,s.name,count,s.precision])]));
      if (view.camera===signature) return;
      view.camera=signature; view.layer.clearLayers();
      const nearby=new Map();
      for(const group of groups.values()) { const k=group.pin.join(","); if(!nearby.has(k)) nearby.set(k,[]); nearby.get(k).push(group.id); }
      for(const {id,pin,type,priority,count,sites:group} of groups.values()) {
        const samePoint=nearby.get(pin.join(",")), i=samePoint.indexOf(id), angle=2*Math.PI*i/samePoint.length-Math.PI/2;
        const radius=samePoint.length>1?Math.max(19,7*samePoint.length):0;
        const dx=Math.cos(angle)*radius, dy=Math.sin(angle)*radius;
        const title = `${label(priority)} · ${type==="household" ? areaLabel(group[0].site)+" · "+fmt.format(count)+(count===1?" household record":" household records") : TYPES[type][0]+" · "+group.length+" assessed "+(group.length===1?"site":"sites")}`;
        const icon=L.divIcon({className:"wash-map-symbol",iconSize:[35,35],iconAnchor:[16-dx,16-dy],html:`<span class="wash-pin wash-${type} wash-marker-${priority}">${TYPES[type][1]}${count>1 ? `<small>${fmt.format(count)}</small>` : ""}</span>`});
        const marker=L.marker(pin,{icon}).addTo(view.layer);
        marker.getElement()?.setAttribute("aria-label",title);
        marker.bindTooltip(esc(title));
        const expandable=Boolean(exactFeed&&groups.get(id).points?.length);
        marker.bindPopup(`<strong>${esc(title)}</strong><ul class="wash-popup-list">${rowButtons(group,id)}</ul>${expandable?"<p>Zooming to recorded household GPS points…</p>":""}`,{maxHeight:225});
        marker.on("popupopen",()=>{view.markerSelection={key:id,expanded:expandable};view.tableSite="";view.gpsPoint=null;view.selected=group[0].site.id;view.page=0;update(view);});
      }
      if(groups.size) view.map.fitBounds([...groups.values()].map(g=>g.pin),{padding:[34,34],maxZoom:11});
      else view.map.setView([-17.6,178.25],7);
    }
    function drawExpandedGps(view,group) {
      if(!exactFeed||!view.gpsLayer) return;
      const points=group?.points || [];
      const key=points.length?JSON.stringify([group.id,points]):"";
      if((view.gpsKey||"")===key)return;
      const wasExpanded=Boolean(view.gpsKey);
      view.gpsKey=key;
      view.gpsLayer.clearLayers();
      view.gpsMarkers=new Map();
      if(!points.length) {
        if(wasExpanded&&view.gpsOverview) view.map.setView(view.gpsOverview.center,view.gpsOverview.zoom,{animate:false});
        view.gpsOverview=null;
        return;
      }
      if(!wasExpanded) view.gpsOverview={center:view.map.getCenter(),zoom:view.map.getZoom()};
      const color={urgent:"#b91c2c",high:"#a95107",verify:"#2454a5"}[group.priority];
      view.map.closePopup();
      for(const {pin,count} of points) {
        const title=`${label(group.priority)} · ${fmt.format(count)} household ${count===1?"record":"records"} at this GPS point`;
        const icon=window.L.divIcon({className:"wash-map-symbol",iconSize:[28,28],iconAnchor:[14,14],html:`<span style="display:grid;place-items:center;width:28px;height:28px;border-radius:50%;border:2px solid white;background:${color};color:white;font-weight:bold">${count===1?"H":fmt.format(count)}</span>`});
        const marker=window.L.marker(pin,{icon,zIndexOffset:1000}).addTo(view.gpsLayer);
        const pointKey=pin.join(",");
        view.gpsMarkers.set(pointKey,marker);
        marker.getElement()?.setAttribute("aria-label",title);
        marker.bindTooltip(esc(title));
        marker.bindPopup(`<strong>${esc(title)}</strong><p>${esc(areaLabel(group.sites[0].site))}</p><p>Latitude: ${esc(pin[0])}<br>Longitude: ${esc(pin[1]>180?pin[1]-360:pin[1])}</p>`);
        marker.on("popupopen",()=>{view.gpsPoint=pointKey; update(view);});
      }
      view.map.fitBounds(points.map(p=>p.pin),{padding:[44,44],maxZoom:17,animate:false});
    }
    const renderSourceLink = ({name,href}) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
    function detail(view,site) {
      if(!site) return '<p class="section-kicker">SELECTED LOCATION</p><h3>No selected location</h3><p>Choose a marker or a row when assessment sites are available.</p>';
      const listed=site.activities.filter(a=>diaryFilters(view,a));
      const rows=listed.map(a=>`<li><div><strong>${esc(a["UNICEF Unit*"]||"Sector not reported")}</strong><span class="wash-activity-status wash-status-${activityStatus(a["Implementation Status*"])}">${esc(a["Implementation Status*"]||"Status not reported")}</span></div><p>${esc(a["Activity Title*"]||"Untitled activity")}</p><small>${esc(a["El Niño Phase*"]||"Phase not reported")} · ${esc(a["Activity Type*"]||"Type not reported")} · ${esc(api.date(a["Activity Date*"]))}</small>${a["Entry ID"]?`<button class="wash-site-pick" type="button" data-entry="${esc(a["Entry ID"])}">View diary entry</button>`:""}</li>`).join("");
      const findings=[...site.findings].map(([finding,types])=>`<li>${esc(finding)}${types.size?` <small>(${esc([...types].sort(byName).join(", "))})</small>`:""}</li>`).join("");
      const sourceTypes=[...site.sources].sort(byName);
      const matchingReports=reportedSources.filter(report=>sourceTypes.some(type=>sourceKey(type)===report.key));
      return `<p class="section-kicker">SELECTED LOCATION</p><h3>${esc(site.name)}</h3><p>Fiji · ${esc(areaLabel(site))}</p>
        <div class="wash-tags"><span class="wash-priority wash-${site.priority}">${site.type==="household" ? "Highest priority: " : ""}${label(site.priority)}</span><span>${esc(TYPES[site.type][0])}</span><span>${esc(site.precision)}</span></div>
        <p><strong>Assessment type${sourceTypes.length>1?"s":""}:</strong> ${esc(sourceTypes.join(", ")||"Not recorded")}</p>
        ${matchingReports.length?`<ul>${matchingReports.map(item=>`<li>${renderSourceLink(item)}</li>`).join("")}</ul>`:""}
        ${site.type==="household" ? `<p>${fmt.format(site.records)} assessment records ${site.markerScoped?"in this marker":"in this area"} (${fmt.format(site.priorityRecords)} urgent or high). ${exactFeed?"Select a household cluster to see the individual assessment rows.":"This public register displays household totals; exact GPS and individual assessments require the restricted map."}</p>` :
        `<details ${findings?"open":""}><summary>WASH assessment findings</summary>${findings?`<ul>${findings}</ul>`:"<p>No findings recorded.</p>"}</details>
        <h4>Matched Activity Diary entries</h4>${rows?`<ul class="wash-activities">${rows}</ul>`:`<p>${site.activities.length ? "No matched entries for these diary filters." : esc(matchLabel(site))+"."}</p>`}`}
        ${view.hot ? "" : `<button class="wash-site-pick" type="button" data-wash-open="${esc(site.id)}">Open in WASH Hotspots</button>`}`;
    }
    function getModel() {
      const diary = api.getDiary();
      if (!model || currentDiary!==diary) {model=build(rows,diary,Boolean(exactFeed));currentDiary=diary;}
      return model;
    }
    function activityAreas() {
      return matchedActivityAreas(getModel());
    }
    function update(view) {
      if (!active(view)) return;
      const diary = api.getDiary();
      const sites=getModel().sites;
      const f=key=>control(view,key)?.value||"";
      options(view,"division","All divisions",values(sites.map(s=>s.division)));
      const divSites=sites.filter(s=>!f("division")||s.division===f("division"));
      options(view,"province","All provinces",values(divSites.map(s=>s.province)));
      const provSites=divSites.filter(s=>!f("province")||s.province===f("province"));
      options(view,"tikina","All tikina",values(provSites.map(s=>s.tikina)));
      options(view,"type","All site types",Object.entries(TYPES).map(([key,[value]])=>[key,value]));
      options(view,"priority","All priorities", [["urgent","Urgent"],["high","High"],["verify","Verify"]]);
      options(view,"sector","All diary sectors",values(diary.filter(a=>normalize(a["Country*"])==="fiji").map(a=>a["UNICEF Unit*"])));
      options(view,"status","All diary statuses",values(diary.filter(a=>normalize(a["Country*"])==="fiji").map(a=>a["Implementation Status*"])));
      if(view.hot) options(view,"followup","All locations",[["missing","No matched diary update"],["unmapped","Unmapped locations"],["verify","Verify priority"]]);
      const q=normalize(f("query"));
      const p=f("priority");
      const scope=provSites.filter(s=>(!f("tikina")||s.tikina===f("tikina"))&&(!f("type")||s.type===f("type"))&&(!p||(s.type==="household" ? s.byPriority[p] : s.priority===p))&&(!q||normalize(s.name+" "+areaLabel(s)).includes(q)))
        .map(s=>p&&s.type==="household"?{...s,priority:p,records:s.byPriority[p],priorityRecords:p==="verify"?0:s.byPriority[p],householdBand:p,pin:householdPlacements(s,p)[0]?.pin||null,precision:householdPrecision(s,p)}:s);
      const mapSites=scope.filter(s=>((!f("sector")&&!f("status"))||s.activities.some(a=>diaryFilters(view,a))) &&
        (f("followup")==="missing" ? api.diaryReady()&&s.type!=="household"&&!s.activities.length : f("followup")==="unmapped" ? !s.pin : f("followup")==="verify" ? s.priority==="verify" : true));
      const geography=[f("division"),f("province"),f("tikina")].filter(Boolean).join(" › ")||"Fiji · All divisions";
      renderPriorityChart(view,mapSites,geography);
      const k=kpis(scope);
      const note=state==="error" ? (everLoaded?"Assessment refresh failed · showing last loaded results.":"WASH assessment unavailable. Check the Google Sheet connection and select Refresh.") :
        state==="loading" ? "Connecting to the Fiji WASH assessment…" : !model.validRows ? "The assessment tab contains no recognized priority records." :
        `${fmt.format(model.validRows)} source assessment records loaded · ${!api.diaryReady() ? "waiting for the Activity Diary" : !model.named ? "no Fiji diary entries name a site yet" : fmt.format(model.named)+" Fiji diary entries name a site or ID"}.`;
      view.root.querySelector(".wash-connection").textContent=note;
      view.root.querySelector(".wash-assessment-links > div").innerHTML=(reportedSources.length?`<ul>${reportedSources.map(item=>`<li>${renderSourceLink(item)}</li>`).join("")}</ul>` : "<p>No report links loaded.</p>") +
        (sourceState==="error" ? "<p>Report links could not be refreshed.</p>" : sourceState==="loading" ? "<p>Loading assessment report links…</p>" : "");
      if(view.hot) view.root.querySelector(".wash-kpis").innerHTML=Object.entries({
        community:"Priority communities / villages",school:"Priority schools",health:"Priority health facilities",household:"Priority household records",verify:"Locations to verify"
      }).map(([key,name])=>`<article><span>${name}</span><strong>${everLoaded ? fmt.format(k[key]) : "—"}</strong><small>${key==="verify"?"Verify · not counted as priority":key==="household"?"Urgent or high · assessment rows":"Urgent or high · distinct sites"}</small></article>`).join("");
      const groups=markerGroups(mapSites), selectedGroup=groups.get(view.markerSelection?.key);
      if(!selectedGroup) {view.markerSelection=null;view.gpsPoint=null;}
      if(view.tableSite&&!mapSites.some(s=>s.id===view.tableSite))view.tableSite="";
      const selectedSite=mapSites.find(s=>s.id===view.tableSite);
      const shownGroups=restrictMarkers(groups,view.tableSite,selectedGroup?.id);
      const filtered=selectedGroup?markerRows(selectedGroup,view.markerSelection.siteId||view.tableSite):selectedSite?[selectedSite]:mapSites;
      const markerFilter=view.root.querySelector(".wash-marker-filter");
      markerFilter.hidden=!selectedGroup&&!selectedSite;
      markerFilter.innerHTML=selectedGroup?`<span><strong>Filtered by map selection</strong> · ${label(selectedGroup.priority)}${selectedGroup.type==="household"?" · "+esc(areaLabel(filtered[0]||selectedGroup.sites[0].site))+" · "+fmt.format(filtered.reduce((sum,s)=>sum+s.records,0))+" assessment records":""}</span> <button class="wash-site-pick" type="button" data-wash-clear-marker>Clear map selection</button>`:"";
      if(!selectedGroup&&selectedSite) markerFilter.innerHTML=`<span><strong>Filtered by table selection</strong> · ${esc(selectedSite.type==="household"?areaLabel(selectedSite):selectedSite.name)}${shownGroups.size?"":" · No map pin available"}</span> <button class="wash-site-pick" type="button" data-wash-clear-marker>Clear selection</button>`;
      if(exactFeed&&selectedGroup?.points?.length) {
        markerFilter.insertAdjacentHTML("beforeend",view.markerSelection.expanded?
          `<span>${fmt.format(selectedGroup.points.length)} distinct GPS points</span><button class="wash-site-pick" type="button" data-wash-collapse-gps>Collapse GPS points</button>`:
          '<button class="wash-site-pick" type="button" data-wash-expand-gps>Expand GPS points</button>');
      }
      const site=filtered.find(s=>s.id===view.selected)||filtered[0];
      view.selected=site?.id||"";
      view.root.querySelector(".wash-detail").innerHTML=detail(view,site);
      const start=Math.max(0,Math.min(view.page,Math.ceil(filtered.length/15)-1));
      view.page=start;
      view.root.querySelector(".wash-count").textContent=`${fmt.format(filtered.length)} locations / household area groups`;
      view.root.querySelector(".wash-list").innerHTML=filtered.length?`<table><thead><tr><th>Location</th><th>Province / Tikina</th><th>Priority</th><th>Assessment records</th><th>Diary coverage</th><th>Map precision</th></tr></thead><tbody>${filtered.slice(start*15,start*15+15).map(s=>`<tr><td><button class="wash-site-pick" type="button" data-wash-site="${esc(s.id)}" aria-pressed="${String(s===site)}">${esc(s.name)}</button><small>${esc(TYPES[s.type][0])}</small></td><td>${esc([s.province,s.tikina].filter(Boolean).join(" / ")||"Not recorded")}</td><td><span class="wash-priority wash-${s.priority}">${label(s.priority)}</span></td><td>${fmt.format(s.records)}</td><td>${esc(matchLabel(s))}</td><td>${esc(s.precision)}</td></tr>`).join("")}</tbody></table>`:'<p class="wash-empty">No locations to show for these filters.</p>';
      view.root.querySelector(".wash-pager").innerHTML=filtered.length>15?`<button type="button" data-wash-page="-1" ${start===0?"disabled":""}>Previous</button><span>Page ${start+1} of ${Math.ceil(filtered.length/15)}</span><button type="button" data-wash-page="1" ${(start+1)*15>=filtered.length?"disabled":""}>Next</button>`:"";
      const householdRegister=view.root.querySelector(".wash-household-register");
      const assessmentRows=exactFeed&&view.markerSelection?.expanded?clusterAssessmentRows(selectedGroup):[];
      const visibleRows=view.gpsPoint?assessmentRows.filter(row=>row.pin.join(",")===view.gpsPoint):assessmentRows;
      householdRegister.hidden=!assessmentRows.length;
      householdRegister.innerHTML=assessmentRows.length?`<h4>Individual household assessments · ${fmt.format(visibleRows.length)}</h4>${view.gpsPoint?'<button type="button" class="wash-site-pick" data-wash-clear-point>Show all assessments in this cluster</button>':""}
        <table><thead><tr><th>Assessment</th><th>Priority</th><th>GPS point</th></tr></thead><tbody>
        ${visibleRows.map(row=>`<tr><td><details><summary>Assessment ${fmt.format(row.key)}</summary><p>Type: ${esc(row.type)}</p><p>${esc(row.findings||"No assessment finding reported.")}</p></details></td><td>${label(row.priority)}</td><td><button type="button" class="wash-site-pick" data-wash-point="${esc(row.pin.join(","))}">${esc(row.pin[0])}, ${esc(row.pin[1]>180?row.pin[1]-360:row.pin[1])}</button></td></tr>`).join("")}</tbody></table>`:"";
      if(view.hot){
        view.root.querySelector(".wash-review summary span").textContent=`(${model.needsReview.length})`;
        view.root.querySelector(".wash-review > div").innerHTML=model.needsReview.length?`<ul>${model.needsReview.map(({row,reason})=>`<li>${esc(reason)} · ${esc(row["UNICEF Unit*"]||"Sector not reported")}${row["Entry ID"]?` · <button type="button" class="wash-site-pick" data-entry="${esc(row["Entry ID"])}">Review diary entry</button>`:""}</li>`).join("")}</ul>`:"<p>No unconfirmed diary links to review.</p>";
      }
      markers(view,shownGroups);
      drawExpandedGps(view,view.markerSelection?.expanded?selectedGroup:null);
    }
    const render = () => views.forEach(update);
    async function refresh() {
      if(request) return request;
      const loadRows=(async()=>{
        try {
          if (!exactFeed && !api.settings.dataUrl) throw Error("No WASH assessment connection configured");
          const result=await api.read({...api.settings,dataUrl:exactFeed||api.settings.dataUrl,redirect:exactFeed?"error":"follow",signal:AbortSignal.timeout(12000)},REQUIRED);
          rows=result;model=null;everLoaded=true;state="ok";
        } catch(error) {state="error";console.warn("Fiji WASH assessment:",error.message);}
        finally {render();api.onLocationsChanged?.();}
      })();
      const loadSources=(async()=>{
        try {
          const data=await api.read({dataUrl:api.settings.linksDataUrl,signal:AbortSignal.timeout(12000)},["Assessments","Link"]);
          reportedSources=sourceLinks(data,api.safeUrl);sourceState="ok";
        } catch(error) {sourceState="error";console.warn("Fiji assessment report links:",error.message);}
        finally {render();}
      })();
      request=Promise.allSettled([loadRows,loadSources]).finally(()=>{request=null;});
      return request;
    }
    return {refresh,render,activityAreas};
  }

  function matchedActivityAreas(model) {
    const matches = new Map();
    for (const {type,division,province,tikina,activities} of model.sites) {
      if (type === "household" || !division || !province || !tikina) continue;
      for (const row of activities) matches.set(row,{division,province,tikina});
    }
    return matches;
  }
  const api = {mount,build,kpis,priorityTotals,SITE_FIELD,REQUIRED,activityStatus,sourceLinks,sourceKey,householdPlacements,restrictedFeed,markerGroups,markerRows,restrictedHouseholdClusters,restrictMarkers,clusterAssessmentRows,matchedActivityAreas};
  if (typeof module !== "undefined" && module.exports) module.exports=api;
  else window.WashHotspots=api;
})();
