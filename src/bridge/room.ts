import { Group, ShaderMaterial } from 'three'
import { Shell, Haze, dark, joint, steel, ceramic, ice, lamp, diode, edge, gold, red } from './fabrication'
import { Plot } from './plot'
import { watch } from './watch'

export type Cabin = ReturnType<typeof cabin>
export type Layout = 'flag'|'flight'|'optic'|'network'

function strip(b:Shell,glow:Haze,x:number,y:number,z:number,w:number,h:number,color=ice) {
  b.plate(x,y,z,w,h,.008,color,0,1.35)
  glow.add(b,[x,y,z+.012],w*1.56,h*13,color,.37)
}

function touch(b:Shell,x:number,y:number,z:number,w:number,h:number,n:number) {
  b.plate(x,y,z,w,h,.022,joint,.016)
  for(let j=0;j<3;j++) for(let i=0;i<n;i++) {
    const lit=(i*37+j*11+1)%13
    const paint=lit<2?gold:lit<5?diode:lit===8?ice:steel
    b.plate(x+w*.92*((i+.5)/n-.5),y+h*.263*(j-1),z+.011,w*.74/n,h*.179,.01,paint,0,paint===steel?.1:1)
  }
}

function consoleBank(b:Shell,plot:Plot,glow:Haze,sign:number) {
  const color=sign>0?gold:diode
  b.plate(0,-.114,-.056,.814,.596,.128,dark,.063)
  b.plate(0,0,.001,.795,.431,.045,ceramic,.032)
  b.plate(0,0,.019,.778,.416,.026,joint,.028)
  plot.screen(sign<0?'condition':'nav',b.frame,[0,.011,.034],.706,.351)
  for(const k of [-1,1]){
    b.plate(.371*k,.021,.034,.01,.165,.006,steel)
    b.plate(.371*k,.14,.035,.01,.051,.006,color,0,1.4)
    b.plate(.235*k,-.187,.034,.135,.016,.006,steel)
    for(let j=0;j<4;j++)
      b.plate(k*(.107-j*.014),-.188,.035,.007,.009,.005,j>0?gold:ice,0,1)
  }
  b.at([0,-.256,.085],[-.745,0,0],()=>{
    b.plate(0,0,-.035,.802,.182,.079,dark,.024)
    touch(b,-.111,0,.011,.507,.152,12)
    for(let i=0;i<3;i++){
      b.at([.191+i*.073,0,.016],[Math.PI/2,0,0],()=>{
        b.profile([0,0,0],[[0,.032,.032],[.017,.032,.032],[.025,.027,.027]],i===2?gold:steel,12)
        b.tube([0,.025,0],[0,.03,0],.017,joint)
      })
    }
  })
  glow.add(b,[0,0,.05],1.34,.77,color,.079)
}

// A raised command station with a lower watch floor beyond. Dials and haptic
// controls belong to the room mesh. All readouts are projected onto their glass.
function command(b:Shell,plot:Plot,glow:Haze,flight:boolean) {
  for(const sign of [-1,1]) {
    b.at([sign*1.06,-.67,-1.664],[-.376,-sign*.48,0],()=>{
      consoleBank(b,plot,glow,sign)
    })
    b.plate(sign*1.08,-1.286,-1.876,.36,.733,.404,steel,.09)
    b.plate(sign*.524,-.924,-1.626,.13,.292,.238,dark,.038)
    strip(b,glow,sign*.525,-.803,-1.501,.103,.008,gold)
  }
  b.plate(0,-1.19,-1.694,1.75,.663,.418,dark,.082)
  b.at([0,-.959,-1.391],[-.95,0,0],()=>{
    b.plate(0,0,-.018,1.193,.465,.103,steel,.055)
    touch(b,-.37,.024,.043,.264,.332,5)
    touch(b,.37,.024,.043,.264,.332,5)
    b.plate(0,.001,.042,.353,.314,.02,joint,.027)
    for(let i=0;i<17;i++) b.plate(0,.128-i*.016,.053,.295,.005,.007,i===0?ice:dark,0,.48)
  })
  b.profile([0,-1.66,-2.69],[
    [0,.459,.459],[.161,.347,.347],[.311,.347,.347],[.399,.707,.707],
    [.508,.73,.73],[.563,.679,.679]
  ],dark,32)
  b.tube([0,-1.189,-2.69],[0,-1.173,-2.69],.731,diode,32,1.9)
  b.tube([0,-1.097,-2.69],[0,-1.089,-2.69],.563,ice,32,1.6)
  b.tube([0,-1.089,-2.69],[0,-1.081,-2.69],.542,steel,32)
  glow.add(b,[0,-1.06,-2.3],1.53,.66,diode,.34)
  b.at([0,-.766,-2.836],[-1.09,0,0],()=>{
    plot.screen('scope',b.frame,[0,0,0],1.373,1.373)
    glow.add(b,[0,0,.003],1.65,1.83,diode,.143)
  })
  if(flight) return
  for(const sign of [-1,1]) {
    b.plate(sign*2.8,-1.21,-2.08,3.27,.376,.168,dark,.076)
    b.tube([sign*1.185,-.951,-2.08],[sign*4.44,-.951,-2.08],.039,steel)
    for(let i=0;i<6;i++) {
      b.plate(sign*(1.25+i*.613),-1.315,-2.054,.052,.733,.132,steel,.012)
      strip(b,glow,sign*(1.552+i*.613),-1.129,-1.99,.475,.012)
    }
  }
}

function desk(b:Shell,p:Plot,glow:Haze,side:number,standing:boolean){
  b.plate(0,.445,-.772,1.472,.779,.491,dark,.087)
  b.plate(0,.782,-.679,1.65,.105,.624,steel,.036)
  b.at([0,.798,-.525],[-1.33,0,0],()=>{
    b.plate(0,0,0,1.536,.33,.078,joint,.058)
    touch(b,-.399,0,.042,.607,.288,11)
    touch(b,.399,0,.042,.607,.288,11)
  })
  b.at([0,1.165,-.94],[-.187,0,0],()=>{
    b.plate(0,0,-.02,1.392,.72,.07,steel,.054)
    b.plate(0,0,.022,1.367,.695,.021,joint,.038)
    p.screen(standing?(side<0?'signals':'telemetry'):side<0?'flight':'tracking',b.frame,[0,0,.035],1.298,.641)
    glow.add(b,[0,0,.045],1.85,1.214,diode,.085)
    for(const sign of [-1,1]) {
      b.plate(sign*.798,0,-.02,.181,.626,.08,dark,.029)
      for(let i=0;i<12;i++) {
        b.plate(sign*.798,.229-i*.041,.026,.107,.018,.014,(i*13)%7<2?gold:diode,0,.76)
      }
    }
  })
  strip(b,glow,0,.665,-.518,1.293,.016)
}

function wall(b:Shell,glow:Haze,width:number){
  const count=Math.ceil(width/1.3), unit=width/count
  b.plate(0,.15,-.11,width,4.95,.166,joint)
  for(let i=0;i<count;i++) {
    const x=-width/2+(i+.5)*unit
    for(let j=0;j<3;j++){
      const y=-1.302+j*1.457
      b.plate(x,y,0,unit-.023,1.434,.11,dark,.044)
      b.plate(x,y,.046,unit-.123,1.341,.072,steel,.098)
      b.plate(x,y,.079,unit-.16,1.296,.018,dark,.087)
      b.plate(x,y+.48,.092,unit-.34,.108,.033,joint,.011)
    }
    b.plate(x-unit/2,.145,.094,.13,4.832,.184,steel,.025)
    b.plate(x,1.454,.149,unit-.115,.223,.263,joint,.041)
    strip(b,glow,x,1.451,.287,unit-.219,.046,lamp)
    b.plate(x,-1.283,.154,unit-.095,.243,.265,joint,.024)
    strip(b,glow,x,-1.261,.29,unit-.228,.025)
  }
}

/** One continuous panoramic opening, framed by a structural arch that carries
 * the header display and a pair of suspended light banks. */
function canopy(b:Shell,plot:Plot,glow:Haze){
  b.plate(0,-1.719,-6.68,10.48,1.288,.348,dark,.09)
  b.plate(0,-1.109,-6.48,10.59,.155,.484,steel,.043)
  b.plate(0,-1.166,-6.235,10.24,.112,.033,joint,.015)
  b.plate(0,2.64,-6.523,10.356,1.079,.494,dark,.142)
  b.plate(0,2.194,-6.31,10.309,.246,.491,steel,.071)
  b.plate(0,2.172,-6.044,10.29,.151,.12,joint,.025)
  b.plate(0,2.685,-6.002,10.405,.69,.401,steel,.047)
  b.plate(0,2.457,-5.823,2.733,.423,.115,dark,.072)
  b.plate(0,2.419,-5.73,2.623,.32,.037,joint,.048)
  plot.screen('title',b.frame,[0,2.419,-5.68],2.5,.256)
  plot.screen('compass',b.frame,[0,1.679,-6.178],4.628,.463)
  for(const sign of [-1,1]) {
    b.plate(sign*2.915,2.35,-5.942,2.658,.288,.427,dark,.038)
    b.plate(sign*2.905,2.333,-5.691,2.411,.104,.114,joint,.017)
    strip(b,glow,sign*2.905,2.333,-5.625,2.159,.049)
    glow.add(b,[sign*2.905,2.334,-5.469],3.95,1.184,diode,.176)
    for (let i=0;i<16;i++){
      b.plate(sign*(.712+i*.17),2.117,-5.949,.092,.019,.018,i%5?dark:gold,0,.71)
    }
    strip(b,glow,sign*2.591,-1.167,-6.214,4.561,.024,gold)
    for(let i=0;i<6;i++){
      b.plate(sign*(.388+i*.786),2.183,-5.974,.731,.059,.031,steel,.018)
      b.plate(sign*(.388+i*.786),2.084,-6.233,.65,.045,.177,joint)
    }
    b.at([sign*5.555,.376,-4.714],[0,-sign*1.331,0],()=>{
      b.plate(0,2.19,0,3.581,.993,.405,dark,.088)
      b.plate(0,-2.095,0,3.62,1.234,.405,dark,.092)
      b.plate(0,1.839,.136,3.59,.346,.448,steel,.065)
      strip(b,glow,0,1.828,.371,3.213,.038)
      b.plate(0,-1.421,.136,3.59,.132,.432,steel,.024)
      strip(b,glow,0,-1.438,.359,3.213,.018,gold)
    })
    b.at([sign*4.62,1.98,-6.03],[0,0,-sign*.536],()=>{
      b.plate(0,0,.015,1.748,.493,.665,dark,.111)
      b.tube([-.68,-.243,.29],[.67,-.243,.29],.04,steel)
      b.tube([-.447,-.245,.289],[.57,-.245,.289],.043,gold,8,.75)
      b.tube([-.51,-.267,.041],[.58,-.267,.041],.031,joint)
      for(let k=0;k<5;k++) b.plate(-.48+k*.24,-.265,.118,.041,.073,.287,steel,.016)
      b.plate(0,-.033,.36,1.629,.271,.151,steel,.035)
      b.plate(0,-.031,.443,1.387,.159,.035,joint,.027)
      for(let i=0;i<12;i++) b.plate(-.578+i*.104,-.03,.476,.053,.119,.062,i<2?gold:steel,0,i<2?1.3:0)
    })
  }
  for(let i=-3;i<=3;i++){
    b.plate(i*1.378,2.763,-1.08,1.355,.161,10.783,steel,.027)
    for(let j=0;j<6;j++){
      b.plate(i*1.378,2.634,-5.082+j*1.687,1.269,.109,1.636,dark,.031)
      b.plate(i*1.378,2.564,-5.082+j*1.687,1.121,.061,1.487,joint,.014)
    }
    if(i!==0){
      b.plate(i*1.378,2.408,-.861,.265,.215,9.631,joint,.036)
      for(let j=0;j<5;j++) {
        b.plate(i*1.378,2.295,-4.512+j*1.858,.047,.026,1.606,ice,.008,.83)
      }
    }
  }
}

function bulkheads(b:Shell,p:Plot,glow:Haze){
  b.plate(0,-2.216,-1.184,12.349,.183,11.001,joint)
  b.plate(0,-1.924,.893,12.349,.474,6.104,dark)
  b.plate(0,2.898,-1.188,12.349,.208,11.19,joint)
  for(let i=-5;i<=5;i++) for(let j=0;j<10;j++){
    b.plate(i*1.065,j<4?-2.088:-1.648,j*1.041-5.856,1.05,.087,1.026,steel,.025)
  }
  b.at([0,0,3.886],[0,Math.PI,0],()=>{
    wall(b,glow,12.154)
    b.plate(0,-.065,.385,2.679,3.478,.518,joint,.308)
    b.plate(0,-.065,.609,2.304,3.177,.154,steel,.279)
    for(const sign of [-1,1]){
      b.plate(sign*.514,-.103,.678,1.009,2.983,.069,dark,.131)
      b.plate(sign*.93,-.087,.741,.044,2.409,.042,diode,0,1.5)
      b.plate(sign*.071,.102,.741,.136,.355,.09,joint,.022)
    }
    b.plate(0,1.142,.724,1.801,.232,.115,joint,.031)
    p.screen('title',b.frame,[0,1.142,.792],1.73,.173)
    strip(b,glow,0,1.519,.667,2.088,.048,gold)
  })
  for(const sign of [-1,1]){
    b.at([sign*5.934,0,.362],[0,-sign*Math.PI/2,0],()=>{
      wall(b,glow,7.273)
      b.plate(-sign*3.312,.279,.213,.507,5.086,.428,dark,.083)
      b.plate(-sign*3.312,.279,.46,.197,4.675,.127,joint,.045)
      b.plate(-sign*3.312,.279,.532,.055,4.174,.026,gold,.01,1.28)
    })
    b.plate(sign*1.522,-1.587,.657,.078,.035,5.37,diode,0,1.26)
  }
}

function shipStation(b:Shell,p:Plot,glow:Haze,material:ShaderMaterial,layout:Layout) {
  canopy(b,p,glow)
  bulkheads(b,p,glow)
  command(b,p,glow,false)
  const crew: ReturnType<typeof watch>[]=[]
  function watchDesk(x:number,y:number,z:number,yaw:number,standing=false) {
    b.at([x,y,z],[0,yaw,0],()=>{
      if(standing) b.at([0,.363,0],[0,0,0],()=>desk(b,p,glow,Math.sign(x),standing))
      else desk(b,p,glow,Math.sign(x),standing)
    })
    if(layout!=='network') crew.push(watch(material,x,y,z,yaw,crew.length*2.881,standing))
  }
  for(const s of [-1,1]){
    b.plate(s*2.283,-1.933,-4.061,2.022,.258,2.687,dark,.093)
    b.plate(s*2.283,-1.823,-4.061,1.96,.043,2.6,steel,.086)
    watchDesk(s*2.287,-1.804,-3.852,s*.355)
    watchDesk(s*4.056,-2.027,-4.817,-s*.136,true)
    for(let i=0;i<2;i++) watchDesk(s*4.467,-1.596,-.894+2.203*i,-s*Math.PI*.5)
  }
  return crew
}

function closeCabin(b:Shell,p:Plot,glow:Haze,optic:boolean) {
  const color=optic ? red : ice
  if(optic) {
    // Three nested concentric plates around the optical opening.
    for(let j=0;j<3;j++) for(let i=0;i<48;i++){
      b.at([0,0,-3.63-j*.29],[0,0,Math.PI*i/24],()=>{
        const axis=i*Math.PI/24
        const radius=(2.22+j*.09)/Math.sqrt(1-.721*Math.sin(axis)**2)
        b.plate(0,radius+.678,0,1.342,1.357,.415,dark,.076)
        b.plate(0,radius+.063,.208,.534,.146,.166,steel,.045)
        if(i%3!==0) strip(b,glow,0,radius+.049,.3,.327,.018,color)
      })
    }
    for(let i=0;i<24;i++){
      b.at([0,0,-3.61],[0,0,Math.PI*i/12],()=>{
        const v=i*Math.PI/12
        const radius=2.151/Math.sqrt(1-.721*Math.sin(v)**2)
        b.tube([0,radius+.184,.162],[0,radius+.168,5.316],.143,joint)
        for(let j=0;j<12;j++){
          b.tube([0,radius+.017,.212+j*.429],[0,radius+.017,.438+j*.429],.021,red,6,1.42)
        }
      })
    }
  } else {
    b.plate(0,2.68,-3.95,9.335,1.172,.863,dark,.07)
    for(const sign of [-1,1]){
      b.at([sign*3.512,1.827,-3.65],[0,0,-sign*.558],()=>{
        b.plate(0,0,0,2.847,.522,.52,dark,.074)
        strip(b,glow,0,-.136,.27,2.519,.026,color)
      })
      b.at([sign*4.195,.144,-3.615],[0,0,-sign*.153],()=>{
        b.plate(0,0,0,.54,3.824,.671,steel,.046)
        b.plate(0,0,.376,.398,3.806,.135,dark,.033)
      })
    }
  }
  b.plate(0,-2.467,-3.985,10.203,2.027,.486,dark,.072)
  b.plate(0,-1.768,-3.637,8.374,.508,.732,steel,.063)
  b.plate(0,-1.574,-3.268,8.362,.161,.136,joint,.037)
  strip(b,glow,0,-1.545,-3.197,7.918,.021,color)
  b.plate(0,-1.72,-1.267,9.308,.377,5.176,joint)
  b.plate(0,2.627,-1.118,10.932,.341,5.669,joint)
  b.plate(0,.131,1.322,10.372,5.098,.308,dark)
  b.plate(0,1.619,-3.477,1.595,.254,.207,dark,.053)
  p.screen('title',b.frame,[0,1.619,-3.371],1.467,.147)
  p.screen('compass',b.frame,[0,1.231,-3.428],3.163,.316)
  for(const sign of [-1,1]){
    b.at([sign*4.496,.12,-1.198],[0,-sign*Math.PI/2,0],()=>wall(b,glow,5.558))
    b.at([sign*2.41,-.9,-3.527],[-.245,-sign*.452,0],()=>{
      b.plate(0,0,0,1.354,.754,.241,steel,.046)
      p.screen(sign<0?'tracking':'power',b.frame,[0,0,.126],1.305,.66)
    })
    b.plate(sign*2.484,-1.83,-1.071,1.616,1.628,3.342,dark,.264)
    b.plate(sign*2.212,-1.09,-1.265,1.182,.216,2.344,steel,.092)
    b.plate(sign*1.733,-.978,-1.299,.022,.041,2.341,color,0,.824)
  }
  command(b,p,glow,true)
}

export function cabin(layout:Layout,material:ShaderMaterial) {
  const b=new Shell(), p=new Plot(), glow=new Haze()
  const root=new Group()
  const crew=layout==='flag'||layout==='network'?shipStation(b,p,glow,material,layout):[]
  if(layout==='flight'||layout==='optic') closeCabin(b,p,glow,layout==='optic')
  root.add(b.mesh(material),p.mesh(),glow.mesh())
  for(const member of crew) root.add(member.root)
  return {root,p,crew}
}
