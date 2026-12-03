// Demo catalog. Replace/add entries with metadata from sources you are permitted to access.
const anime = [
 {id:1,title:"Clannad",year:2007,genres:["Drama","Romance"],episodes:23,poster:"https://image.tmdb.org/t/p/w500/9q7I6B4dJ2Jx8g7n6q6q6q6q6q6.jpg",synopsis:"A student meets a mysterious girl and discovers how small encounters can change a life."},
 {id:2,title:"Golden Time",year:2013,genres:["Romance","Drama"],episodes:24,poster:"https://cdn.myanimelist.net/images/anime/12/52091l.jpg",synopsis:"A college freshman navigates friendship, memory, and a new relationship."},
 {id:3,title:"Girls und Panzer",year:2012,genres:["Action","Comedy"],episodes:12,poster:"https://cdn.myanimelist.net/images/anime/ યાદ/placeholder.jpg",synopsis:"A group of students compete in a traditional tank-team sport."},
 {id:4,title:"Violet Evergarden",year:2018,genres:["Drama"],episodes:13,poster:"https://cdn.myanimelist.net/images/anime/1795/95088l.jpg",synopsis:"A former soldier learns to understand emotions while writing letters for others."},
 {id:5,title:"Your Lie in April",year:2014,genres:["Drama","Romance"],episodes:22,poster:"https://cdn.myanimelist.net/images/anime/3/67177l.jpg",synopsis:"A young pianist rediscovers music after meeting a spirited violinist."}
];
const grid=document.querySelector("#animeGrid"), watchGrid=document.querySelector("#watchlistGrid"), search=document.querySelector("#searchInput");
const dialog=document.querySelector("#animeDialog"), dialogContent=document.querySelector("#dialogContent");
let genre="All", query="";
let saved=JSON.parse(localStorage.getItem("haizenime-watchlist")||"[]");
function card(item){return `<article class="anime-card" data-id="${item.id}"><div class="poster-wrap"><img src="${item.poster}" alt="Poster ${item.title}" loading="lazy" onerror="this.src='https://placehold.co/400x600/21171c/ffffff?text=HAIZENIME'"><button class="heart ${saved.includes(item.id)?"saved":""}" data-save="${item.id}" aria-label="Simpan ke watchlist">${saved.includes(item.id)?"♥":"♡"}</button></div><div class="card-info"><h3>${item.title}</h3><div class="meta">${item.year} · ${item.genres.join(" / ")}</div></div></article>`}
function render(){
 const filtered=anime.filter(a=>(genre==="All"||a.genres.includes(genre))&&a.title.toLowerCase().includes(query));
 grid.innerHTML=filtered.map(card).join("");
 document.querySelector("#resultCount").textContent=`${filtered.length} titles`;
 const savedItems=anime.filter(a=>saved.includes(a.id));
 watchGrid.innerHTML=savedItems.map(card).join("");
 document.querySelector("#emptyWatchlist").hidden=savedItems.length>0;
}
function toggleSave(id){saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];localStorage.setItem("haizenime-watchlist",JSON.stringify(saved));render()}
document.addEventListener("click",e=>{
 const save=e.target.closest("[data-save]"); if(save){e.stopPropagation();toggleSave(Number(save.dataset.save));return}
 const item=e.target.closest(".anime-card");if(item)openAnime(Number(item.dataset.id));
});
document.querySelector("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-genre]");if(!b)return;genre=b.dataset.genre;document.querySelectorAll(".chip").forEach(x=>x.classList.toggle("selected",x===b));render()});
search.addEventListener("input",()=>{query=search.value.trim().toLowerCase();render()});
function openAnime(id){
 const a=anime.find(x=>x.id===id);if(!a)return;
 dialogContent.innerHTML=`<div class="detail"><img src="${a.poster}" onerror="this.src='https://placehold.co/400x600/21171c/ffffff?text=HAIZENIME'" alt=""><div><p class="eyebrow">ANIME DETAILS</p><h2>${a.title}</h2><div class="meta">${a.year} · ${a.episodes} episodes · ${a.genres.join(", ")}</div><p>${a.synopsis}</p><button class="btn primary" id="showPlayer">Open video player</button></div></div><div class="video-area" id="playerArea" hidden><video id="videoPlayer" controls playsinline></video><input id="videoUrl" type="url" placeholder="Tempel URL video legal milikmu (MP4/WebM)"><button class="btn primary" id="loadVideo">Load video</button><small>Player ini hanya memutar file/video yang kamu miliki atau berhak gunakan. Jangan tempel tautan stream bajakan atau konten tanpa izin.</small></div>`;
 dialog.showModal();
 document.querySelector("#showPlayer").onclick=()=>document.querySelector("#playerArea").hidden=false;
 document.querySelector("#loadVideo").onclick=()=>{const url=document.querySelector("#videoUrl").value.trim();if(!url)return;const video=document.querySelector("#videoPlayer");video.src=url;video.load()};
}
document.querySelector("#closeDialog").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
render();