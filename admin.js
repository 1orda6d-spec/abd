const $=id=>document.getElementById(id);
const client=window.supabase.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_ANON_KEY);
const show=id=>$(id).classList.remove('hidden'),hide=id=>$(id).classList.add('hidden');
$('loginBtn').onclick=async()=>{
 if(!CONFIG.READY){$('loginMsg').textContent='لوحة الإدارة تحتاج إعداد Supabase وتفعيل حساب المعلمة أولًا.';return}
 const {error}=await client.auth.signInWithPassword({email:$('email').value,password:$('password').value});
 if(error){$('loginMsg').textContent='بيانات الدخول غير صحيحة أو لم يتم إعداد الحساب.';return}
 hide('login');show('dashboard');loadTeams();
};
$('logoutBtn').onclick=async()=>{await client.auth.signOut();hide('dashboard');show('login')};
async function loadTeams(){
 const {data,error}=await client.functions.invoke('admin-dashboard');
 if(error){$('teams').textContent='تعذّر تحميل النتائج. تحقق من صلاحيات حساب الإدارة.';return}
 $('teams').innerHTML='';
 (data.teams||[]).forEach(team=>{
  const card=document.createElement('article');card.className='teamcard';
  const h=document.createElement('h3');h.textContent=`${team.team_name} — ${team.group_name}`;card.append(h);
  const p=document.createElement('p');p.textContent=`الصف: ${team.class_name} | القائد: ${team.leader} | النقاط: ${team.score??'قيد التقييم'}`;card.append(p);
  (team.answers||[]).forEach(a=>{const d=document.createElement('p');d.className='answer';d.textContent=`${a.task_title}: ${a.answer} — ${a.is_correct?'صحيح':'خطأ'}`;card.append(d);if(a.explanation){const x=document.createElement('small');x.textContent='التصحيح: '+a.explanation;card.append(x)}});
  if(team.podcast_url){const audio=document.createElement('audio');audio.controls=true;audio.src=team.podcast_url;audio.className='audio';card.append(audio)}
  $('teams').append(card);
 });
}
