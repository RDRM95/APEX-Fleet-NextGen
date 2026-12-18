import { Group, ShaderMaterial } from 'three'
import { Shell, type Point, dark, joint, edge, steel, ice, diode, gold } from './fabrication'

function seat(b:Shell) {
  b.profile([0,0,0],[[.01,.42,.38],[.05,.42,.38],[.08,.33,.31],[.1,.21,.2]],dark)
  b.tube([0,.1,0],[0,.45,0],.107,steel)
  b.plate(0,.45,0,.55,.12,.49,dark,.035)
  b.at([0,.76,.22],[.13,0,0],()=>{
    b.plate(0,0,0,.54,.59,.119,joint,.092)
    b.plate(0,-.05,.058,.499,.427,.058,steel,.055)
    b.plate(0,-.044,.086,.433,.258,.036,dark,.047)
    b.plate(0,.068,.108,.269,.007,.005,diode,0,1.4)
    for(let j=0;j<6;j++) b.plate(0,.03-j*.025,.105,.298,.01,.01,joint)
    for(const sign of [-1,1]) {
      b.plate(sign*.23,-.007,.067,.04,.455,.045,joint,.013)
      b.plate(sign*.207,.095,.085,.017,.102,.012,edge)
      b.plate(sign*.235,-.015,.091,.017,.112,.01,steel)
    }
  })
  for(const sign of [-1,1]) {
    b.plate(sign*.268,.62,.025,.042,.29,.065,steel,.012)
    b.plate(sign*.27,.733,-.016,.073,.069,.38,dark,.018)
  }
}

const suit=0x23365a
function helmet(b:Shell) {
  b.profile([0,0,0],[
    [0,.08,.12,.001],[.045,.113,.146],[.15,.124,.143],
    [.205,.104,.109,.009],[.241,.058,.062,.021],[.248,.029,.038,.022]
  ],dark,18)
  b.profile([0,.125,0],[
    [0,.124,.14,.009],[.063,.115,.12,.004],[.105,.079,.085,.009],
    [.128,.033,.038,.014]
  ],steel,18)
  b.plate(0,.129,.139,.142,.065,.019,joint,.017)
  b.plate(0,.127,.152,.088,.012,.005,ice,0,1.95)
  for(const side of [-1,1]) {
    b.plate(side*.113,.093,0,.043,.133,.075,steel,.013)
    b.tube([side*.119,.102,0],[side*.145,.102,0],.058,joint)
    b.tube([side*.145,.102,0],[side*.149,.102,0],.039,diode,12,1.4)
    b.tube([side*.149,.102,0],[side*.157,.102,0],.031,steel)
  }
  b.tube([-.14,.088,0],[-.113,.005,-.141],.006,edge)
  b.tube([-.113,.005,-.141],[-.064,.003,-.16],.011,joint)
  b.tube([.13,.074,.01],[.133,.299,.056],.005,dark)
}

function arm(b:Shell,sign:number) {
  const shoulder:Point=[sign*.191,.47,0], elbow:Point=[sign*.289,.186,-.096]
  b.tube(shoulder,elbow,.083,suit,12,0,.068)
  b.tube([sign*.202,.458,0],[sign*.233,.37,-.025],.096,steel,12,0,.093)
  b.tube([sign*.229,.39,-.016],[sign*.234,.371,-.023],.094,gold,12,.38)
  const wrist:Point=[sign*.231,.264,-.386]
  b.tube(elbow,wrist,.079,dark,12,0,.054)
  b.tube([sign*.25,.243,-.292],wrist,.066,steel,12,0,.059)
  b.tube(wrist,[sign*.21,.245,-.497],.055,joint,10,0,.036)
}

// The chair is fixed to the deck, the torso pivots at the waist, the helmet
// follows its own glance, and one forearm reaches independently.
export function watch(material:ShaderMaterial, x:number, y:number, z:number, yaw:number, phase:number, standing=false) {
  const root=new Group()
  root.position.set(x,y,z)
  root.rotation.y=yaw
  const lower=new Shell(), body=new Shell(), head=new Shell(), hand=new Shell()
  if(!standing) seat(lower)
  for(const sign of [-1,1]){
    const knee:Point=[sign*.13,.482,standing?-.04:-.403]
    const ankle:Point=[sign*.154,.094,standing?.031:-.39]
    lower.tube([sign*.107,standing?.929:.56,0],knee,.107,suit,10,0,.081)
    lower.tube(knee,ankle,.083,dark,10,0,.064)
    lower.plate(ankle[0],.075,ankle[2]-.054,.135,.147,.268,joint,.029)
  }
  root.add(lower.mesh(material))
  body.profile([0,0,0],[
    [0,.168,.134],[.18,.151,.111],[.297,.183,.141],
    [.462,.237,.145],[.527,.184,.116],[.571,.083,.081]
  ],suit,14)
  body.profile([0,.46,.012],[
    [0,.246,.152],[.046,.235,.143],[.111,.096,.095]
  ],steel,12)
  body.tube([0,.529,0],[0,.62,0],.118,joint)
  body.tube([0,.563,0],[0,.574,0],.12,diode,16,1.2)
  body.plate(0,.44,.15,.316,.054,.025,dark,.016)
  for(const sign of [-1,1]) {
    body.plate(sign*.127,.44,.164,.044,.017,.009,gold,0,.57)
    body.plate(sign*.104,.33,.119,.04,.198,.029,dark,.007)
    arm(sign>0?hand:body,sign)
  }
  helmet(head)
  const trunk=body.mesh(material), helmetPart=head.mesh(material)
  trunk.position.y=standing?.914:.549
  helmetPart.position.set(0,.595,-.024)
  const reaching=new Group(), rightArm=hand.mesh(material)
  reaching.position.set(.191,.47,0)
  rightArm.position.copy(reaching.position).negate()
  reaching.add(rightArm)
  trunk.add(helmetPart,reaching)
  root.add(trunk)
  return {root,update(time:number) {
    const t=time+phase
    trunk.rotation.x=-.118+.021*Math.sin(t*1.72)
    trunk.rotation.z=.031*Math.sin(t*.83)
    helmetPart.rotation.y=.395*Math.sin(t*.93+Math.sin(t*1.32))
    helmetPart.rotation.x=-.1+.12*Math.sin(t*1.19)
    reaching.rotation.x=.039+.076*Math.sin(t*3.86+.18*Math.sin(t*8.93))
  }}
}
