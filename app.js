// 1. Create a free project at https://supabase.com
// 2. In Supabase Project Settings > API, copy the Project URL and anon/public key.
// 3. Paste them below. Never put a service_role key in frontend code.
const SUPABASE_URL = "PASTE_YOUR_SUPABASE_PROJECT_URL_HERE";
const SUPABASE_ANON_KEY = "PASTE_YOUR_SUPABASE_ANON_KEY_HERE";

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") && !SUPABASE_ANON_KEY.includes("PASTE_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
let currentPoll = null;
let selectedOption = null;
let pollChannel = null;

if (!configured) $("setupNotice").classList.remove("hidden");

$("addChoice").addEventListener("click", () => {
  const fields = document.querySelectorAll(".choice-input");
  if (fields.length >= 6) return;
  const input = document.createElement("input");
  input.className = "choice-input";
  input.maxLength = 80;
  input.placeholder = `Choice ${fields.length + 1}`;
  input.required = true;
  $("choices").appendChild(input);
});

$("createForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) return showCreate("Please complete the Supabase setup first.");
  const creator = $("creatorName").value.trim();
  const question = $("question").value.trim();
  const options = [...document.querySelectorAll(".choice-input")].map(x => x.value.trim()).filter(Boolean);
  if (options.length < 2 || options.length > 6) return showCreate("Please provide 2 to 6 choices.");
  showCreate("Creating your poll...");
  const code = makeCode();
  const { data, error } = await db.from("polls").insert({
    code, creator_name: creator, question, options
  }).select().single();
  if (error) return showCreate(error.message);
  showCreate("Poll created successfully!");
  await loadPoll(code);
});

$("joinButton").addEventListener("click", async () => {
  const code = $("pollCode").value.trim().toUpperCase();
  if (!code) return;
  await loadPoll(code);
});

$("pollCode").addEventListener("keydown", e => { if (e.key === "Enter") $("joinButton").click(); });

async function loadPoll(code) {
  if (!db) return showCreate("Please complete the Supabase setup first.");
  $("pollMessage").textContent = "Loading poll...";
  const { data, error } = await db.from("polls").select("*").eq("code", code).maybeSingle();
  if (error || !data) {
    $("activePoll").classList.add("hidden");
    $("pollMessage").textContent = error ? error.message : "Poll not found. Check the code and try again.";
    return;
  }
  currentPoll = data;
  selectedOption = null;
  $("activePoll").classList.remove("hidden");
  $("activeQuestion").textContent = data.question;
  $("pollCodeLabel").textContent = `POLL CODE: ${data.code}`;
  $("pollCode").value = data.code;
  await renderPoll();
  if (pollChannel) await db.removeChannel(pollChannel);
  pollChannel = db.channel(`poll-${data.id}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "votes", filter: `poll_id=eq.${data.id}` }, renderPoll)
    .subscribe();
  $("activePoll").scrollIntoView({behavior:"smooth", block:"start"});
}

async function renderPoll() {
  if (!currentPoll) return;
  const { data: votes, error } = await db.from("votes").select("option_index").eq("poll_id", currentPoll.id);
  if (error) { $("pollMessage").textContent = error.message; return; }
  const counts = currentPoll.options.map((_, i) => votes.filter(v => v.option_index === i).length);
  const total = votes.length;
  $("voteCount").textContent = `${total} ${total === 1 ? "vote" : "votes"}`;
  $("voteOptions").innerHTML = "";
  currentPoll.options.forEach((option, i) => {
    const button = document.createElement("button");
    button.className = "vote-option" + (selectedOption === i ? " selected" : "");
    button.textContent = option;
    button.addEventListener("click", () => castVote(i));
    $("voteOptions").appendChild(button);
  });
  $("results").innerHTML = "";
  currentPoll.options.forEach((option, i) => {
    const percent = total ? Math.round(counts[i] / total * 100) : 0;
    const row = document.createElement("div");
    row.className = "result-row";
    const label = document.createElement("div");
    label.className = "result-label";
    const name = document.createElement("strong"); name.textContent = option;
    const stat = document.createElement("span"); stat.textContent = `${counts[i]} · ${percent}%`;
    label.append(name, stat);
    const track = document.createElement("div"); track.className = "bar-track";
    const fill = document.createElement("div"); fill.className = "bar-fill"; fill.style.width = `${percent}%`;
    track.appendChild(fill); row.append(label, track); $("results").appendChild(row);
  });
}

async function castVote(index) {
  if (!currentPoll) return;
  const voterKey = `votesync-voted-${currentPoll.id}`;
  if (localStorage.getItem(voterKey)) {
    $("pollMessage").textContent = "This browser has already voted in this poll.";
    return;
  }
  const voterId = getVoterId();
  const { error } = await db.from("votes").insert({
    poll_id: currentPoll.id, option_index: index, voter_id: voterId
  });
  if (error) {
    $("pollMessage").textContent = error.code === "23505" ? "You have already voted in this poll." : error.message;
    return;
  }
  localStorage.setItem(voterKey, "yes");
  selectedOption = index;
  $("pollMessage").textContent = "Your vote has been submitted. Results update live!";
  await renderPoll();
}

$("copyLink").addEventListener("click", async () => {
  const url = new URL(location.href);
  url.searchParams.set("poll", currentPoll.code);
  try { await navigator.clipboard.writeText(url.toString()); $("pollMessage").textContent = "Poll link copied!"; }
  catch { $("pollMessage").textContent = `Share this code: ${currentPoll.code}`; }
});

function makeCode() { return Math.random().toString(36).substring(2, 8).toUpperCase(); }
function getVoterId() {
  let id = localStorage.getItem("votesync-voter-id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("votesync-voter-id", id); }
  return id;
}
function showCreate(message) { $("createMessage").textContent = message; }

const sharedCode = new URLSearchParams(location.search).get("poll");
if (sharedCode) { $("pollCode").value = sharedCode; if (configured) loadPoll(sharedCode.toUpperCase()); }
