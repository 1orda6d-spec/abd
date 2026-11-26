const $ = id => document.getElementById(id);
const client = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
let team=null, tasks=[], index=0, recorder=null, chunks=[], recordedBlob=null;
const localTasks = [
 {id:"mutanabbi",title:"المهمة الأولى: أبو الطيب المتنبي",prompt:"اكتبوا معلومتين عن المتنبي، واذكروا لماذا لُقّب بهذا الاسم.",type:"text",hint:"فكّروا في عصره وشهرته وسبب اللقب."},
 {id:"grammar",title:"المهمة الثانية: صحّحوا الجملة",prompt:"ذهب الطلاب إلى المكتبة وقرأو كتابن مفيدن. اكتبوا الجملة صحيحة.",type:"text",hint:"انتبهوا إلى واو الجماعة والتنوين."},
 {id:"i3rab",title:"المهمة الثالثة: الإعراب",prompt:"أعربوا: كتبَ الصحفيُّ الخبرَ.",type:"text",hint:"ابحثوا عن الفعل والفاعل والمفعول به."},
 {id:"verbs",title:"المهمة الرابعة: أنواع الأفعال",prompt:"صنّفوا الأفعال التالية إلى ماضٍ ومضارع وأمر: كتبَ، يقرأُ، ادرسْ، لعبَ، يستمعُ، اكتبْ.",type:"text",hint:"الماضي حدث وانتهى، والمضارع يحدث الآن أو يتجدد، والأمر طلب."},
 {id:"poetry",title:"المهمة الخامسة: تحدّي الشعر",prompt:"اشرحوا معنى: «على قدر أهل العزم تأتي العزائم».",type:"text",hint:"ما العلاقة بين قوة الإرادة وعظمة الأعمال؟"},
 {id:"interview",title:"المهمة السادسة: مقابلة صحفية",prompt:"اكتبوا ثلاثة أسئلة لمقابلة الخليل بن أحمد الفراهيدي، ثم اكتبوا إجابات تخيلية مناسبة.",type:"text",hint:"فكّروا في علم العَروض والمعاجم وخدمة اللغة."},
 {id:"promo",title:"المهمة السابعة: إعلان صوتي",prompt:"سجّلوا إعلانًا قصيرًا يشجّع على الاعتزاز باللغة العربية.",type:"audio",hint:"اجعلوا الرسالة قصيرة وواضحة ومشجعة."}
];
function setMsg(id,msg){$(id).textContent=msg}
function show(id){$(id).classList.remove('hidden')}
function hide(id){$(id).classList.add('hidden')}
$('startBtn').onclick=async()=>{
 const fields=['teamName','groupName','className','leader','members','teamCode'];
 if(fields.some(x=>!$(x).value.trim())) return setMsg('joinMsg','يرجى تعبئة جميع الخانات.');
 const payload={team_name:$('teamName').value.trim(),group_name:$('groupName').value.trim(),class_name:$('className').value.trim(),leader:$('leader').value.trim(),members:$('members').value.trim(),join_code:$('teamCode').value.trim()};
 if(!CONFIG.READY) { team={...payload,id:'demo-'+Date.now()}; tasks=localTasks; hide('join');show('game');renderTask();return; }
 const {data,error}=await client.functions.invoke('join-team',{body:payload});
 if(error||!data?.team_id) return setMsg('joinMsg','تعذّر التسجيل. تأكدوا من رمز الفريق وإعداد الموقع.');
 team={...payload,id:data.team_id,token:data.team_token}; tasks=data.tasks||localTasks; hide('join');show('game');renderTask();
};
function renderTask(){
 if(index>=tasks.length){hide('game');show('podcast');return}
 const t=tasks[index]; $('teamLabel').textContent=team.team_name; $('progress').textContent=`المهمة ${index+1} من ${tasks.length}`;
 $('taskTitle').textContent=t.title; $('taskPrompt').textContent=t.prompt; $('hintText').textContent=t.hint||'اقرؤوا السؤال بهدوء وفكروا قبل تثبيت الإجابة.';
 const area=$('taskArea');area.innerHTML='';
 if(t.type==='choice'){
  const s=document.createElement('select');s.id='answer';s.innerHTML='<option value="">اختاروا إجابة</option>'+t.options.map((o,i)=>`<option value="${i}">${o}</option>`).join('');area.append(s);
 }else if(t.type==='audio'){
  const f=document.createElement('input');f.type='file';f.accept='audio/*';f.id='answer';area.append(f);
 }else{
  const a=document.createElement('textarea');a.id='answer';a.rows=5;a.placeholder='اكتبوا إجابة الفريق هنا';area.append(a);
 }
}
$('sendBtn').onclick=async()=>{
 const t=tasks[index], el=$('answer');if(!el||!el.value?.trim()) return setMsg('taskMsg','اكتبوا الإجابة أو اختاروها قبل المتابعة.');
 const answer=el.value.trim();
 if(CONFIG.READY){const {error}=await client.functions.invoke('submit-answer',{body:{team_id:team.id,team_token:team.token,task_id:t.id,answer}});if(error)return setMsg('taskMsg','لم تُثبّت الإجابة. حاولوا التأكد من الاتصال.');}
 else console.info('Demo answer saved locally only:',t.id,answer);
 index++;setMsg('taskMsg','تم تثبيت الإجابة. انتقلوا إلى المهمة التالية.');renderTask();
};
$('recordBtn').onclick=async()=>{
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});recorder=new MediaRecorder(stream);chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recorder.onstop=()=>{recordedBlob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});$('preview').src=URL.createObjectURL(recordedBlob);show('preview');stream.getTracks().forEach(t=>t.stop());};
 recorder.start();$('recordBtn').disabled=true;$('stopBtn').disabled=false;setMsg('recordStatus','التسجيل جارٍ...');
 }catch(e){setMsg('recordStatus','لم نتمكن من تشغيل الميكروفون. استخدموا اختيار ملف صوتي.')}
};
$('stopBtn').onclick=()=>{if(recorder?.state==='recording')recorder.stop();$('recordBtn').disabled=false;$('stopBtn').disabled=true;setMsg('recordStatus','انتهى التسجيل ويمكنكم الاستماع إليه قبل التسليم.')};
$('uploadBtn').onclick=async()=>{
 const file=$('audioFile').files[0]||recordedBlob;if(!file)return setMsg('podcastMsg','سجّلوا البودكاست أو اختاروا ملفًا صوتيًا أولًا.');
 if(!CONFIG.READY)return setMsg('podcastMsg','هذا وضع تجريبي: لا يتم إرسال الصوت إلى موقع المعلمة حتى يتم ربط قاعدة البيانات والاستضافة.');
 const fd=new FormData();fd.append('team_id',team.id);fd.append('team_token',team.token);fd.append('audio',file,'podcast.webm');
 const {error}=await client.functions.invoke('submit-podcast',{body:fd});if(error)return setMsg('podcastMsg','تعذّر تسليم البودكاست. تحققوا من الاتصال.');
 setMsg('podcastMsg','تم تسليم البودكاست بنجاح. انتظروا موعد عرض النتائج!');
};
