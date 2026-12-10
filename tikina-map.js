/* Map-tab interventions are derived from the Activity Diary, not WASH assessments. */
(() => {
  "use strict";
  const clean = v => String(v ?? "").trim();
  const key = v => clean(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const divisionKey = v => key(v).replace(/ division$/,"");
  const provinceKey = v => key(v).replace(/ province$/,"");
  const tikinaKey = v => key(v).replace(/^tikina (?:of )?/,"").replace(/ tikina$/,"");
  const countryKey = v => key(v);
  const sectorName = row => clean(row["UNICEF Unit*"]) || "Sector not reported";
  const geography = collection => collection.features.map(feature => {
    const p = feature.properties;
    return {id:String(p.objectid),division:clean(p.adm1_name).replace(/ Division$/i,""),province:p.adm2_name,tikina:p.adm3_name,feature};
  });
  const areaName = a => [a.division,a.province,a.tikina].join(" · ");

  function build(areas, rows, directory, siteField, matchedAreas = new Map()) {
    const find = ({tikina,division,province}) => areas.filter(area =>
      tikinaKey(area.tikina) === tikinaKey(tikina) &&
      (!division || divisionKey(area.division) === divisionKey(division)) &&
      (!province || provinceKey(area.province) === provinceKey(province)));
    const placements = [], unresolved = [];
    for (const row of rows) {
      if (countryKey(row["Country*"]) !== "fiji") continue;
      const division = clean(row["Admin 1"]), province = clean(row["Admin 2"]);
      const text = clean(row["Location / Admin Area"]);
      const explicit = clean(row["Admin 3"]) ||
        (text.match(/(?:^|[;,·|])\s*tikina\s*:\s*([^;,·|\n]+)/i)?.[1] || "").trim();
      const siteName = clean(row[siteField]);
      let candidates = [], method = "";
      if (explicit) {
        candidates = find({tikina:explicit,division,province});
        method = "Tikina recorded in Activity Diary";
      } else if (siteName) {
        const hotspot = matchedAreas.get(row);
        const namedSites = hotspot ? [hotspot] : directory.filter(site => key(site.site) === key(siteName));
        if (namedSites.length) {
          candidates = [...new Set(namedSites.flatMap(site => find(site)))].filter(area =>
            (!division || divisionKey(area.division) === divisionKey(division)) &&
            (!province || provinceKey(area.province) === provinceKey(province)));
          method = hotspot ? "Tikina from matched WASH site" : "Tikina from verified site reference";
        }
      }
      const item = {row,siteName,sector:sectorName(row)};
      if (candidates.length === 1) placements.push({...item,area:candidates[0],method});
      else unresolved.push({...item,reason:candidates.length > 1 ? "Tikina is ambiguous; add Division and Province" :
        method ? "Tikina could not be confirmed; check Division, Province and Tikina" : "No confirmed Tikina; add Tikina to the diary"});
    }
    return {placements,unresolved};
  }

  function mount(api) {
    const {get,escape:esc} = api;
    let index = [], phase = "new", model, lastRows, map, layer, drawnSelection;
    const choices = (id, all, values) => {
      const el = get(id), previous = el.value;
      el.innerHTML = `<option value="">${esc(all)}</option>` + values.map(([value,label])=>
        `<option value="${esc(value)}">${esc(label)}</option>`).join("");
      if (values.some(([value])=>value===previous)) el.value=previous;
    };
    const activity = ({row,siteName,method,reason}) => {
      const title = esc(row["Activity Title*"] || "Untitled activity");
      const id = clean(row["Entry ID"]);
      return `<li>${id ? `<button class="wash-site-pick" type="button" data-entry="${esc(id)}">${title}</button>` : `<strong>${title}</strong>`}
        <span>${esc(siteName || "Site name not recorded")}</span>
        <small>${esc(api.date(row["Activity Date*"]))} · ${esc(row["Implementation Status*"] || "Status not reported")} · ${esc(method || reason)}</small></li>`;
    };
    const groupedActivities = items => {
      const groups = new Map();
      for (const item of items) {
        if (!groups.has(item.sector)) groups.set(item.sector,[]);
        groups.get(item.sector).push(item);
      }
      return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([sector,entries])=>
        `<section class="tikina-sector-group"><h4>${esc(sector)} · ${entries.length}</h4><ul class="tikina-diary-list">${entries.map(activity).join("")}</ul></section>`).join("");
    };
    function draw(visible, area) {
      const container = get("tikina-map");
      if (!window.L) { container.textContent = "Map tiles unavailable. You can still browse activities from the filters and list."; return; }
      if (!map) {
        map = L.map(container,{minZoom:5, maxZoom:15}).setView([-17.55,179],6);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
          maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://unosat-geodrr.cern.ch/data/rest/services/Hosted/FJI_Admin_HDX/FeatureServer/3">Fiji Bureau of Statistics / UNOSAT</a>'
        }).addTo(map);
      }
      map.invalidateSize();
      if (layer) layer.remove();
      const count = new Map();
      for (const item of visible) count.set(item.area.id,(count.get(item.area.id)||0)+1);
      const land = index.filter(a=>count.has(a.id)||area===a.id);
      let selected;
      layer = L.geoJSON(land.map(a=>a.feature),{
        coordsToLatLng: ([lon,lat]) => L.latLng(lat,lon<0 ? lon+360 : lon),
        style: feature => ({color:String(feature.properties.objectid)===area?"#073048":"#007ab1",weight:2,
          fillColor:"#00a7df",fillOpacity:count.has(String(feature.properties.objectid)) ? .48 : .09}),
        onEachFeature: (feature,shape) => {
          const loc = index.find(a=>a.id===String(feature.properties.objectid));
          if (loc.id===area) selected=shape;
          const n = count.get(loc.id)||0;
          shape.bindTooltip(esc(`${loc.tikina} · ${loc.province} · ${n} diary ${n===1?"entry":"entries"}`));
          shape.on("click",()=>{get("tikina-area").value=loc.id; paint(true);});
        }
      }).addTo(map);
      const selection = area || "all";
      if (drawnSelection !== selection) {
        if (selected?.getBounds().isValid()) map.fitBounds(selected.getBounds(),{padding:[26,26],maxZoom:11});
        else map.setView([-17.55,179],6);
        drawnSelection=selection;
      }
    }
    function paint(recenter=false) {
      if (get("tikina-map-content").hidden || !get("view-map").classList.contains("active")) return;
      if (!model) return;
      const sector = get("tikina-sector").value, area = get("tikina-area").value;
      const selectedArea = index.find(a=>a.id===area);
      const visible = model.placements.filter(item=>!sector||sector===item.sector);
      const scoped = visible.filter(item=>!area||item.area.id===area);
      const unassigned = model.unresolved.filter(item=>!sector||sector===item.sector);
      const title = selectedArea ? areaName(selectedArea) : "All tikina";
      const cards = !selectedArea && scoped.length ? [...new Set(scoped.map(item=>item.area))].sort((a,b)=>areaName(a).localeCompare(areaName(b))).map(loc=>{
        const list = scoped.filter(item=>item.area===loc);
        return `<details class="tikina-area-group"><summary>${esc(areaName(loc))} · ${list.length}</summary>${groupedActivities(list)}</details>`;
      }).join("") : groupedActivities(scoped);
      get("tikina-results").innerHTML = `<h3>${esc(title)}</h3><p>${phase==="error" ? "Tikina boundaries failed to load. Entries are available below." :
        !api.ready() ? "Waiting for the Activity Diary." : `${scoped.length} mapped ${scoped.length===1?"entry":"entries"}${sector?" · "+esc(sector):""}`}</p>${cards}`;
      get("tikina-unmapped-label").textContent = `${unassigned.length} entries without a confirmed tikina`;
      get("tikina-unmapped-list").innerHTML = `<p>These entries are not placed on the map. This list covers the selected sector across Fiji.</p>${groupedActivities(unassigned) || "<p>No entries to review for this selection.</p>"}`;
      if (recenter) drawnSelection=null;
      draw(visible,area);
    }
    function render(rows) {
      lastRows=rows;
      if (phase==="new") {
        phase="loading";
        get("tikina-results").textContent="Loading Fiji tikina boundaries…";
        fetch("data/fiji-tikina.geojson?v=44").then(r=>{
          if (!r.ok) throw new Error("Boundaries unavailable");
          return r.json();
        }).then(data=>{index=geography(data);phase="ready";render(lastRows);})
          .catch(()=>{phase="error";render(lastRows);});
      }
      if (phase==="loading") return;
      model=build(index,rows,api.siteDirectory,api.siteField,api.activityAreas());
      const sectors=[...new Set([...model.placements,...model.unresolved].map(a=>a.sector))].sort();
      choices("tikina-sector","All diary sectors",sectors.map(name=>[name,name]));
      choices("tikina-area","All tikina",[...index].sort((a,b)=>areaName(a).localeCompare(areaName(b))).map(a=>[a.id,areaName(a)]));
      paint();
    }
    get("tikina-sector").addEventListener("change",()=>paint());
    get("tikina-area").addEventListener("change",()=>paint());
    return {render};
  }
  const api={mount,build,geography};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else window.TikinaMap=api;
})();
