'use strict';
const EscuditoGestion = (() => {
  const HOUR = 3600000, REOPEN_HOURS = 48, MAX_RESOLUTION_HOURS = 24;
  const categories = ['Requerimiento', 'Consulta', 'Falla'];
  const statuses = ['Nuevo', 'En atención', 'En seguimiento', 'Esperando al usuario', 'Resuelto', 'Cerrado', 'Reabierto'];
  const priorities = ['Urgente', 'Alta', 'Media', 'Baja'];
  const defaultMatrix = {
    Urgente: {responseMinutes:15, resolutionHours:4},
    Alta: {responseMinutes:30, resolutionHours:8},
    Media: {responseMinutes:120, resolutionHours:16},
    Baja: {responseMinutes:240, resolutionHours:24}
  };
  const teams = [
    {id:'funcional', name:'Soporte funcional', members:['agente-1','agente-2']},
    {id:'inventario', name:'Inventario y operaciones', members:['agente-2']},
    {id:'acceso', name:'Acceso y permisos', members:['agente-3']}
  ];
  const users = [
    {id:'usuario-a', name:'Usuario de prueba A', company:'Empresa de prueba A', role:'Cliente', status:'Activo'},
    {id:'usuario-b', name:'Usuario de prueba B', company:'Empresa de prueba B', role:'Cliente', status:'Activo'},
    {id:'usuario-c', name:'Usuario de prueba C', company:'Empresa de prueba C', role:'Cliente', status:'Activo'},
    {id:'agente-1', name:'Agente de prueba 1', company:'Equipo de soporte', role:'Soporte', status:'Activo'},
    {id:'agente-2', name:'Agente de prueba 2', company:'Equipo de soporte', role:'Soporte', status:'Activo'},
    {id:'agente-3', name:'Agente de prueba 3', company:'Equipo de soporte', role:'Soporte', status:'Activo'}
  ];
  const copy = x => JSON.parse(JSON.stringify(x));
  const iso = ms => new Date(ms).toISOString();
  function enrich(rows, now=Date.now()) {
    const meta = [
      ['Consulta','Media','funcional','agente-1',6,null],
      ['Falla','Alta','funcional','agente-2',18,12],
      ['Falla','Media','funcional','agente-1',80,72],
      ['Requerimiento','Baja','inventario','agente-2',26,null],
      ['Falla','Alta','acceso','agente-3',7,1],
      ['Falla','Urgente','funcional','agente-1',4,null]
    ];
    return rows.map((row,i)=>{
      const t=copy(row), [category,priority,teamId,assigneeId,age,closedAge]=meta[i];
      Object.assign(t,{category,priority,teamId,assigneeId,slaRule:copy(defaultMatrix[priority]),requesterId:'usuario-'+['a','b','a','c','b','c'][i],createdAt:iso(now-age*HOUR),slaStartedAt:iso(now-age*HOUR),firstResponseAt:iso(now-(age-.25)*HOUR),resolvedAt:closedAge===null?null:iso(now-(closedAge+.1)*HOUR),closedAt:closedAge===null?null:iso(now-closedAge*HOUR),cycles:[]});
      if(closedAge!==null)t.status='Cerrado';
      if(t.status==='Reabierto'){
        t.slaStartedAt=iso(now-2*HOUR);t.firstResponseAt=null;
        t.cycles=[{startedAt:iso(now-4*HOUR),resolvedAt:iso(now-3.5*HOUR),closedAt:iso(now-3*HOUR),reopenedAt:iso(now-2*HOUR)}];
      }
      return t;
    });
  }
  function validateMatrix(matrix){
    for(const p of priorities){const x=matrix[p];if(!x||!Number.isFinite(x.responseMinutes)||!Number.isFinite(x.resolutionHours)||x.responseMinutes<=0||x.resolutionHours<=0||x.resolutionHours>MAX_RESOLUTION_HOURS||x.responseMinutes>x.resolutionHours*60)return 'Cada prioridad necesita tiempos positivos: primera atención antes de la resolución y resolución de máximo 24 horas.';}
    for(let i=1;i<priorities.length;i++){const a=matrix[priorities[i-1]],b=matrix[priorities[i]];if(a.responseMinutes>b.responseMinutes||a.resolutionHours>b.resolutionHours)return 'Una prioridad mayor debe tener tiempos iguales o más cortos que la siguiente.';}
    return '';
  }
  function sla(t,matrix=defaultMatrix,now=Date.now()){
    const rule=t.slaRule||matrix[t.priority], start=Date.parse(t.slaStartedAt||t.createdAt);
    const result={};
    for(const [key,offset,end] of [['response',rule.responseMinutes*60000,t.firstResponseAt],['resolution',rule.resolutionHours*HOUR,t.resolvedAt]]){
      const due=start+offset, endAt=end?Date.parse(end):null;
      result[key]={dueAt:iso(due),completed:!!end,overdue:(endAt??now)>due,remainingMs:due-(endAt??now)};
    }
    return result;
  }
  function canReopen(t,now=Date.now()){
    const closed=Date.parse(t.closedAt), elapsed=now-closed;
    return t.status==='Cerrado' && Number.isFinite(closed) && elapsed>=0 && elapsed<=REOPEN_HOURS*HOUR;
  }
  function reopen(t,reason,now=Date.now(),matrix=defaultMatrix){
    if(!canReopen(t,now))return {ok:false,error:'Este caso solo puede reabrirse durante las 48 horas posteriores al cierre. Puedes crear un nuevo ticket relacionado.'};
    if(typeof reason!=='string'||reason.trim().length<8)return {ok:false,error:'Cuéntanos brevemente por qué necesitas reabrir el caso.'};
    t.cycles.push({startedAt:t.slaStartedAt,firstResponseAt:t.firstResponseAt,resolvedAt:t.resolvedAt,closedAt:t.closedAt,reopenedAt:iso(now),priority:t.priority,slaRule:copy(t.slaRule)});
    Object.assign(t,{status:'Reabierto',closedAt:null,resolvedAt:null,firstResponseAt:null,slaStartedAt:iso(now),slaRule:copy(matrix[t.priority]),published:false,reviewed:false,resolution:false,confirmed:false,kind:'Solución en revisión'});
    t.events.push('Se reabrió el caso: '+reason.trim()+'. Se inició un nuevo seguimiento y se retiró la respuesta de la biblioteca de prueba.');
    return {ok:true};
  }
  function close(t,now=Date.now()){
    if(t.status!=='Resuelto'||!t.resolvedAt)return {ok:false,error:'Primero registra la respuesta y marca el caso como resuelto.'};
    t.status='Cerrado';t.closedAt=iso(now);t.events.push('Se cerró el caso. La reapertura está disponible hasta '+iso(now+48*HOUR)+'.');return {ok:true};
  }
  function assign(t,fields,now=Date.now(),matrix=defaultMatrix){
    if(t.status==='Cerrado')return {ok:false,error:'El ticket está cerrado. Usa la reapertura si aún está dentro del plazo.'};
    const team=teams.find(x=>x.id===fields.teamId), user=users.find(x=>x.id===fields.requesterId);
    if(typeof fields.response!=='string'||!categories.includes(fields.category)||!priorities.includes(fields.priority)||!team||!team.members.includes(fields.assigneeId)||!user||user.role!=='Cliente'||user.company!==t.company||!statuses.includes(fields.status))return {ok:false,error:'Revisa la categoría, prioridad, usuario y responsable del equipo.'};
    if((t.status==='Cerrado' && fields.status!=='Cerrado')||(t.status!=='Cerrado' && fields.status==='Cerrado')||(fields.status==='Reabierto'&&t.status!=='Reabierto'))return {ok:false,error:'Usa las acciones de cierre y reapertura del ticket para respetar los plazos.'};
    if(fields.status==='Resuelto' && (fields.response||'').trim().length<10)return {ok:false,error:'Explica la respuesta de soporte antes de marcar el ticket como resuelto.'};
    if(fields.status==='Resuelto' && !t.firstResponseAt && fields.response.trim()===t.answer)return {ok:false,error:'Registra una respuesta nueva para este seguimiento antes de marcarlo como resuelto.'};
    const before=t.status, beforePriority=t.priority;
    Object.assign(t,{category:fields.category,priority:fields.priority,teamId:fields.teamId,assigneeId:fields.assigneeId,requesterId:fields.requesterId,status:fields.status});
    if(beforePriority!==t.priority)t.slaRule=copy(matrix[t.priority]);
    if(fields.response.trim()!==t.answer){t.answer=fields.response.trim();if(t.answer&&!t.firstResponseAt)t.firstResponseAt=iso(now);t.resolution=false;t.confirmed=false;t.reviewed=false;t.published=false;t.kind='Respuesta de soporte';}
    if(before!==t.status && t.status==='Resuelto')t.resolvedAt=iso(now);
    if(!['Cerrado','Resuelto'].includes(t.status)){t.resolvedAt=null;t.published=false;if(before==='Resuelto'){t.resolution=false;t.confirmed=false;t.reviewed=false;t.kind='Solución en revisión';}}
    t.events.push('Gestión actualizada en la prueba: '+t.category+', prioridad '+t.priority+', '+team.name+', '+users.find(x=>x.id===t.assigneeId).name+', '+t.status+'.');
    return {ok:true};
  }
  function related(t,id,now=Date.now(),matrix=defaultMatrix){
    return {...copy(t),id,status:'Nuevo',createdAt:iso(now),slaStartedAt:iso(now),slaRule:copy(matrix[t.priority]),closedAt:null,resolvedAt:null,firstResponseAt:null,cycles:[],relatedId:t.id,answer:'Pendiente de atención. El usuario solicita revisar un problema relacionado con '+t.id+'.',steps:[],resolution:false,confirmed:false,privacy:false,reviewed:false,published:false,kind:'Consulta pendiente',events:['Se creó un nuevo ticket relacionado con '+t.id+'. El caso anterior conserva su historial.']};
  }
  function applyMatrix(rows,matrix){const error=validateMatrix(matrix);if(error)return {ok:false,error};for(const t of rows)if(!['Resuelto','Cerrado'].includes(t.status))t.slaRule=copy(matrix[t.priority]);return {ok:true};}
  return {HOUR,REOPEN_HOURS,MAX_RESOLUTION_HOURS,categories,statuses,priorities,defaultMatrix,teams,users,copy,enrich,validateMatrix,sla,canReopen,reopen,close,assign,related,applyMatrix};
})();
if(typeof module!=='undefined')module.exports=EscuditoGestion;
