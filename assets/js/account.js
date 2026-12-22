/* Optional Gati account: email one-time link, preferences, follows, and the signed-in report path.
   Public pages stay open without this file. Citizen reports are unverified and never official alerts. */
(function () {
  const G = window.Gati, CFG = window.GATI_SUPABASE, PAGE = document.body.dataset.page;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const $ = (id) => document.getElementById(id);
  const HAZ = {
    "बाढी / Flood": "flood", "पहिरो / Landslide": "landslide", "सडक अवरोध / Road blocked": "road_block",
    "पुल क्षति / Bridge damage": "road_block", "भारी वर्षा / Heavy rain": "other",
    "हिमताल/हिमपहिरो / Glacial lake or avalanche": "snow", "भूकम्प / Earthquake": "earthquake",
    "आगलागी / Fire": "fire", "बिजुली/सञ्चार अवरोध / Power or telecom outage": "other", "अन्य / Other": "other"
  };
  const HAZ_NE = { flood: "बाढी", landslide: "पहिरो", road_block: "सडक अवरोध", snow: "हिम", fire: "आगलागी", earthquake: "भूकम्प", other: "अन्य" };
  const HAZ_EN = { flood: "Flood", landslide: "Landslide", road_block: "Road blocked", snow: "Snow", fire: "Fire", earthquake: "Earthquake", other: "Other" };
  const ST = {
    pending: ["जाँच हुँदै", "Pending review"], verified: ["जाँचिएको", "Verified"],
    rejected: ["अस्वीकृत", "Rejected"], archived: ["अभिलेख", "Archived"]
  };
  const PHOTO_OK = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const mockOn = local && new URLSearchParams(location.search).get("mock") === "signed-in";

  const mock = {
    user: { id: "00000000-0000-4000-8000-000000000001", email: "preview@example.invalid" },
    profile: { display_name: "Preview", preferred_lang: "ne", email_alerts: false },
    follows: [
      { id: "f1", district: "Gorkha", municipality: null },
      { id: "f2", district: "Rasuwa", municipality: "Gosaikunda" }
    ],
    reports: [
      { id: "r1", hazard_type: "landslide", district: "Rasuwa", municipality: "Gosaikunda", location_text: "Near the trail", description: "Loose stones on the path after rain.", status: "pending", created_at: "2026-12-21T04:15:00Z", photo_path: null },
      { id: "r2", hazard_type: "road_block", district: "Gorkha", municipality: null, location_text: "River crossing", description: "Water over the road this morning.", status: "verified", created_at: "2026-12-20T02:10:00Z", photo_path: null },
      { id: "r3", hazard_type: "flood", district: "Chitwan", municipality: null, location_text: "", description: "Water in the field beside the road.", status: "rejected", created_at: "2026-12-18T08:00:00Z", photo_path: null, moderator_note: "Could not confirm from the details given." },
      { id: "r4", hazard_type: "other", district: "Kathmandu", municipality: null, location_text: "", description: "Older note kept for the archive.", status: "archived", created_at: "2026-12-01T03:00:00Z", photo_path: null }
    ]
  };

  let client = null;
  const ready = (async () => {
    if (mockOn) return { mock: true };
    if (!CFG || !CFG.url || !CFG.key || !window.supabase || !window.supabase.createClient) return null;
    client = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, detectSessionInUrl: true, flowType: "pkce" } });
    return client;
  })();

  const accountUrl = () => new URL((G.root || "./") + "account/", location.href).href.split("#")[0];

  function authMessage(err) {
    const code = String((err && (err.code || err.error_code)) || "");
    const status = err && (err.status || err.statusCode);
    const msg = String((err && (err.message || err.msg || err.error_description)) || "");
    if (status === 429 || code === "over_email_send_rate_limit" || /rate.?limit/i.test(msg) || /over_email_send_rate_limit/i.test(msg))
      return T("धेरै पटक लिङ्क मागियो। केही बेरपछि फेरि प्रयास गर्नुहोस्।", "Too many sign-in emails were requested. Please wait and try again.");
    if (code === "email_address_not_authorized" || /email_address_not_authorized/i.test(msg) || /not authorized/i.test(msg))
      return T("साइन-इन अहिले परीक्षणमा छ, सबैका लागि अझै खुला छैन।", "Sign-in is in testing and is not yet open to everyone.");
    if (/invalid.*email|email.*invalid/i.test(msg))
      return T("इमेल ठेगाना मिलेन। फेरि लेख्नुहोस्।", "That email address does not look right. Please check it.");
    return T("लिङ्क पठाउन सकिएन। पछि फेरि प्रयास गर्नुहोस्।", "Could not send the sign-in link. Please try again later.");
  }

  async function session() {
    await ready;
    if (mockOn) return { user: mock.user };
    if (!client) return null;
    const { data } = await client.auth.getSession();
    return data && data.session;
  }

  async function loadDistricts() {
    const rows = await G.json("data/districts.json");
    const nm = (d) => (G.lang === "ne" ? d.ne : d.en);
    return [...rows].sort((a, b) => nm(a).localeCompare(nm(b), G.lang));
  }

  function fillDistricts(sel, keep) {
    return loadDistricts().then((rows) => {
      const v = keep || sel.value;
      const nm = (d) => (G.lang === "ne" ? d.ne : d.en);
      sel.innerHTML = `<option value="">${T("छान्नुहोस्", "Choose")}</option>` + rows.map((d) => `<option value="${G.esc(d.en)}">${G.esc(nm(d))}</option>`).join("");
      sel.value = v;
      return rows;
    });
  }

  function whenText(iso) {
    const t = Date.parse(iso); if (isNaN(t) || !window.BS) return G.esc(iso || "");
    const d = new Date(t + 345 * 60000);
    const bs = BS.toBS(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (!bs) return G.num(iso.slice(0, 10));
    return G.lang === "ne" ? BS.MN[bs.m - 1] + " " + G.num(String(bs.d)) + ", " + G.num(String(bs.y))
      : BS.ME[bs.m - 1] + " " + bs.d + ", " + bs.y;
  }

  async function signedPhoto(path) {
    if (!path || mockOn || !client) return "";
    const { data, error } = await client.storage.from("report-photos").createSignedUrl(path, 3600);
    return (!error && data && data.signedUrl) || "";
  }

  async function renderReports(box) {
    if (!box) return;
    let rows = [];
    if (mockOn) rows = mock.reports;
    else if (client) {
      const { data, error } = await client.from("citizen_reports").select("id,hazard_type,district,municipality,location_text,description,status,moderator_note,photo_path,created_at,observed_at").order("created_at", { ascending: false });
      if (error) { box.innerHTML = `<p class="note" role="alert">${T("रिपोर्ट लोड गर्न सकिएन।", "Could not load reports.")}</p>`; return; }
      rows = data || [];
    }
    if (!rows.length) { box.innerHTML = `<p class="meta">${T("अहिले कुनै रिपोर्ट छैन।", "No reports yet.")}</p>`; return; }
    const html = [];
    for (const r of rows) {
      const st = ST[r.status] || ST.pending;
      const haz = G.lang === "ne" ? (HAZ_NE[r.hazard_type] || r.hazard_type) : (HAZ_EN[r.hazard_type] || r.hazard_type);
      const photo = r.photo_path ? await signedPhoto(r.photo_path) : "";
      html.push(`<article class="acctrep">
        <p class="chips"><span class="trust t-Unverified">${T("अप्रमाणित", "Unverified")}</span>
          <span class="acctstat acct-${G.esc(r.status)}">${T(st[0], st[1])}</span></p>
        <h3>${G.esc(haz)} · ${G.esc(r.district)}${r.municipality ? " · " + G.esc(r.municipality) : ""}</h3>
        <p class="meta">${whenText(r.created_at)}</p>
        ${r.location_text ? `<p>${G.esc(r.location_text)}</p>` : ""}
        <p>${G.esc(r.description)}</p>
        ${r.moderator_note ? `<p class="meta">${T("जाँच टिप्पणी", "Review note")}: ${G.esc(r.moderator_note)}</p>` : ""}
        ${photo ? `<img class="acctphoto" src="${G.esc(photo)}" alt="">` : ""}
      </article>`);
    }
    box.innerHTML = html.join("");
  }

  async function renderFollows(list, districts) {
    let rows = [];
    if (mockOn) rows = mock.follows;
    else if (client) {
      const { data, error } = await client.from("follows").select("id,district,municipality").order("created_at", { ascending: true });
      if (error) { list.innerHTML = `<li class="note">${T("पछ्याइएका जिल्ला लोड गर्न सकिएन।", "Could not load followed districts.")}</li>`; return; }
      rows = data || [];
    }
    const nameOf = (en) => { const d = (districts || []).find((x) => x.en === en); return d ? (G.lang === "ne" ? d.ne : d.en) : en; };
    if (!rows.length) { list.innerHTML = `<li class="meta">${T("अहिले कुनै जिल्ला पछ्याइएको छैन।", "No districts followed yet.")}</li>`; return; }
    list.innerHTML = rows.map((f) => `<li><span>${G.esc(nameOf(f.district))}${f.municipality ? " · " + G.esc(f.municipality) : ""}</span>
      <button type="button" class="btn alt acctunf" data-id="${G.esc(f.id)}">${T("हटाउनुहोस्", "Unfollow")}</button></li>`).join("");
  }

  async function initAccount() {
    const out = $("acct-out"), inn = $("acct-in");
    const sess = await session().catch(() => null);
    if (!sess) {
      out.hidden = false; inn.hidden = true;
      $("acct-otp").onsubmit = async (e) => {
        e.preventDefault();
        const email = $("acct-email").value.trim(), name = $("acct-name").value.trim().slice(0, 100);
        $("acct-err").hidden = true; $("acct-ok").hidden = true;
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          $("acct-err").hidden = false; $("acct-err").textContent = T("मान्य इमेल लेख्नुहोस्।", "Please enter a valid email."); return;
        }
        $("acct-send").disabled = true;
        try {
          if (!client) throw { message: "no client" };
          const { error } = await client.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: accountUrl(), data: name ? { display_name: name } : {} }
          });
          if (error) throw error;
          $("acct-ok").hidden = false;
          $("acct-ok").textContent = T("लिङ्क पठाइयो। इमेल खोलेर प्रवेश गर्नुहोस्।", "The link was sent. Open your email to sign in.");
        } catch (err) {
          $("acct-err").hidden = false; $("acct-err").textContent = authMessage(err);
        }
        $("acct-send").disabled = false;
      };
      G.onLang(() => {});
      return;
    }

    out.hidden = true; inn.hidden = false;
    let profile = mockOn ? mock.profile : null;
    if (!mockOn && client) {
      const { data } = await client.from("profiles").select("display_name,preferred_lang,email_alerts").eq("id", sess.user.id).maybeSingle();
      profile = data || { display_name: "", preferred_lang: "ne", email_alerts: false };
    }
    const paintWho = () => {
      $("acct-who").textContent = (sess.user.email || "") + (mockOn ? " · " + T("पूर्वावलोकन डेटा", "preview data") : "");
    };
    paintWho();
    $("acct-dname").value = (profile && profile.display_name) || "";
    const lang = (profile && profile.preferred_lang) === "en" ? "en" : "ne";
    document.querySelectorAll('input[name="preferred_lang"]').forEach((el) => { el.checked = el.value === lang; });
    $("acct-mail").checked = !!(profile && profile.email_alerts);

    let districts = [];
    const redraw = async () => {
      districts = await fillDistricts($("acct-dist"), $("acct-dist").value);
      await renderFollows($("acct-follows"), districts);
      await renderReports($("acct-reports"));
      paintWho();
    };
    await redraw();
    G.onLang(redraw);

    $("acct-prof").onsubmit = async (e) => {
      e.preventDefault();
      const display_name = $("acct-dname").value.trim().slice(0, 100) || null;
      const preferred_lang = (document.querySelector('input[name="preferred_lang"]:checked') || {}).value === "en" ? "en" : "ne";
      const email_alerts = $("acct-mail").checked;
      $("acct-prof-msg").hidden = true;
      try {
        if (mockOn) { mock.profile = { display_name, preferred_lang, email_alerts }; }
        else {
          const { error } = await client.from("profiles").update({ display_name, preferred_lang, email_alerts }).eq("id", sess.user.id);
          if (error) throw error;
        }
        if (G.setLang) G.setLang(preferred_lang);
        $("acct-prof-msg").hidden = false; $("acct-prof-msg").className = "note ok";
        $("acct-prof-msg").textContent = T("सुरक्षित भयो।", "Saved.");
      } catch (err) {
        $("acct-prof-msg").hidden = false; $("acct-prof-msg").className = "note";
        $("acct-prof-msg").textContent = T("सुरक्षित गर्न सकिएन।", "Could not save.");
      }
    };

    $("acct-follow").onsubmit = async (e) => {
      e.preventDefault();
      const district = $("acct-dist").value.trim(), municipality = $("acct-muni").value.trim();
      $("acct-follow-msg").hidden = true;
      if (!district) { $("acct-follow-msg").hidden = false; $("acct-follow-msg").textContent = T("जिल्ला छान्नुहोस्।", "Please choose a district."); return; }
      try {
        if (mockOn) mock.follows.push({ id: "f" + Date.now(), district, municipality: municipality || null });
        else {
          const row = { district }; if (municipality) row.municipality = municipality;
          const { error } = await client.from("follows").insert(row);
          if (error) throw error;
        }
        $("acct-muni").value = "";
        await renderFollows($("acct-follows"), districts);
      } catch (err) {
        $("acct-follow-msg").hidden = false;
        $("acct-follow-msg").textContent = T("पछ्याउन सकिएन। यही जिल्ला पहिले नै हुन सक्छ।", "Could not follow. This district may already be on the list.");
      }
    };

    $("acct-follows").onclick = async (e) => {
      const b = e.target.closest("button[data-id]"); if (!b) return;
      try {
        if (mockOn) mock.follows = mock.follows.filter((f) => f.id !== b.dataset.id);
        else { const { error } = await client.from("follows").delete().eq("id", b.dataset.id); if (error) throw error; }
        await renderFollows($("acct-follows"), districts);
      } catch (err) {
        $("acct-follow-msg").hidden = false;
        $("acct-follow-msg").textContent = T("हटाउन सकिएन।", "Could not unfollow.");
      }
    };

    $("acct-outbtn").onclick = async () => {
      if (!mockOn && client) await client.auth.signOut();
      location.href = accountUrl();
    };
  }

  async function offerReport() {
    const sess = await session().catch(() => null);
    const form = $("rf"); if (!form) return;
    if (!sess) return;
    const box = document.createElement("div"); box.className = "card acctoffer"; box.id = "acctoffer";
    const paint = () => {
      box.innerHTML = `<p class="chips"><span class="trust t-Unverified">${T("अप्रमाणित", "Unverified")}</span></p>
        <p><strong>${T("खाताबाट जाँच सूचीमा पठाउनुहोस्", "Send to the review queue from your account")}</strong></p>
        <p class="meta">${T("यो नागरिक रिपोर्ट हो, आधिकारिक सूचना होइन। मोडेरेटरले जाँच्छन्। आधिकारिक चेतावनीका रूपमा देखाइँदैन। तस्विर निजी भण्डारमा जान्छ।",
          "This is a citizen report, not an official notice. A moderator reviews it. It is never shown as an official alert. A photo goes to private storage.")}</p>
        <label class="check"><input type="checkbox" id="acct-consent">
          <span>${T("यो अप्रमाणित नागरिक रिपोर्ट हो, जाँच हुन्छ, र आधिकारिक सूचना होइन भन्ने मलाई थाहा छ।",
            "I understand this is an unverified citizen report, that it will be reviewed, and that it is not an official notice.")}</span></label>
        <p id="acct-rerr" class="note" role="alert" hidden></p>
        <button type="button" class="btn" id="acct-sendrep">${T("जाँचका लागि पठाउनुहोस्", "Send for review")}</button>
        <p class="meta">${T("GitHub बाट पठाउने पुरानो बाटो पनि तल खुला छ।", "The existing GitHub path stays available below.")}</p>`;
    };
    paint(); form.before(box);
    const hint = $("photohint");
    if (hint) hint.innerHTML = `<span class="ne-only">खाताबाट पठाउँदा तस्विर निजी भण्डारमा जान्छ, ५ MB सम्म, JPEG, PNG, WebP, HEIC वा HEIF। अनुहार, घर नम्बर वा पीडितको तस्विर नराख्नुहोस्।</span><span class="en-only">When sent from an account, the photo goes to private storage, up to 5 MB, as JPEG, PNG, WebP, HEIC or HEIF. Avoid faces, house numbers and images of victims.</span>`;
    G.onLang(paint);

    const fail = (msg) => { const el = $("acct-rerr"); if (!el) return; el.hidden = false; el.textContent = msg; };
    box.addEventListener("click", async (e) => {
      if (!e.target.closest("#acct-sendrep")) return;
      const btn = $("acct-sendrep");
      if (!$("hazard").value || !$("district").value || !$("desc").value.trim() || !$("consent").checked || !$("acct-consent") || !$("acct-consent").checked) {
        fail(T("खतरा, जिल्ला, विवरण र दुवै सहमति चाहिन्छ।", "Hazard, district, description and both consent boxes are needed.")); return;
      }
      const desc = $("desc").value.trim();
      if (desc.length < 1 || desc.length > 2000) { fail(T("विवरण १ देखि २००० अक्षरको हुनुपर्छ।", "The description must be 1 to 2000 characters.")); return; }
      btn.disabled = true;
      try {
        const districts = await G.json("data/districts.json");
        const d = districts.find((x) => x.id === $("district").value);
        if (!d) throw new Error("district");
        let lat = null, lon = null;
        const m = $("latlon").value.match(/(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)/);
        if (m) { lat = +(+m[1]).toFixed(4); lon = +(+m[3]).toFixed(4); }
        if (lat != null && (lat < -90 || lat > 90 || lon < -180 || lon > 180)) throw new Error("gps");
        const loc = [$("place").value.trim(), $("ward").value.trim() ? T("वडा ", "Ward ") + $("ward").value.trim() : ""].filter(Boolean).join(", ").slice(0, 300);
        const muni = $("municipality").value.trim();
        let photo_path = null;
        const file = $("photo").files[0];
        if (file) {
          const ext = PHOTO_OK[file.type] || ({ jpg: "jpg", jpeg: "jpg", png: "png", webp: "webp", heic: "heic", heif: "heif" }[(file.name.split(".").pop() || "").toLowerCase()]);
          if (!ext) throw new Error("photo-type");
          if (file.size > 5 * 1024 * 1024) throw new Error("photo-size");
          const uid = sess.user.id;
          const fname = Date.now() + "-" + (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)) + "." + ext;
          photo_path = uid + "/" + fname;
          if (!mockOn) {
            const { error } = await client.storage.from("report-photos").upload(photo_path, file, { contentType: file.type || "image/jpeg", upsert: false });
            if (error) throw error;
          }
        }
        const when = $("when").value;
        const row = {
          hazard_type: HAZ[$("hazard").value] || "other",
          district: d.en,
          municipality: muni || null,
          location_text: loc || null,
          lat, lon,
          description: desc,
          photo_path,
          observed_at: when ? when + ":00+05:45" : null
        };
        if (mockOn) mock.reports.unshift(Object.assign({ id: "r" + Date.now(), status: "pending", created_at: new Date().toISOString() }, row));
        else {
          const { error } = await client.from("citizen_reports").insert(row);
          if (error) throw error;
        }
        form.hidden = true; box.hidden = true;
        const done = $("done"); done.hidden = false;
        done.innerHTML = `<p><strong>${T("रिपोर्ट जाँच सूचीमा गयो। धन्यवाद।", "The report is in the review queue. Thank you.")}</strong> ${T("यो अप्रमाणित नागरिक रिपोर्ट हो, आधिकारिक सूचना होइन।", "This is an unverified citizen report, not an official notice.")} <a href="../account/#reports">${T("मेरा रिपोर्ट", "My reports")}</a></p>`;
        done.scrollIntoView({ behavior: "smooth" });
      } catch (err) {
        const code = err && err.message;
        fail(code === "photo-type" ? T("तस्विर JPEG, PNG, WebP, HEIC वा HEIF हुनुपर्छ।", "The photo must be JPEG, PNG, WebP, HEIC or HEIF.")
          : code === "photo-size" ? T("तस्विर ५ MB भन्दा सानो हुनुपर्छ।", "The photo must be under 5 MB.")
          : T("पठाउन सकिएन। फेरि प्रयास गर्नुहोस्, वा GitHub बाट पठाउनुहोस्।", "Could not send. Try again, or use GitHub."));
        btn.disabled = false;
      }
    });
  }

  window.GatiAccount = { ready, session, mockOn };
  if (PAGE === "account") initAccount().catch(() => { const out = $("acct-out"); if (out) out.hidden = false; });
  if (PAGE === "report") offerReport().catch(() => {});
})();
