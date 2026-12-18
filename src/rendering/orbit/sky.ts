// World-space rays: aim with the camera, never with the viewport.
// The procedural colours are display-referred in both the HDR and direct paths.
import { SCENE_COLOUR_GLSL } from '../sceneColour';

export const globeVertex = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 ray;
uniform mat3 toSky;
void main() {
  vec4 world = modelMatrix * vec4(position,1.);
  ray = toSky*(world.xyz-cameraPosition);
  gl_Position = projectionMatrix*viewMatrix*world;
  #include <logdepthbuf_vertex>
}
`;

export const skyVertex = /* glsl */ `
varying vec3 ray;
uniform mat3 toSky;
void main() {
  ray = toSky*position;
  vec4 projected = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = projected.xyww;
}
`

export const skyFragment = /* glsl */ `
varying vec3 ray;
${SCENE_COLOUR_GLSL}
#ifdef ORBIT_GLOBE
  #include <logdepthbuf_pars_fragment>
#endif
uniform sampler2D noiseMap;
uniform vec3 air, shore, terrain, water, ice, axisOfGlobe;
uniform float sea, clouds, seed;
uniform vec3 planet, sun, moon, companion;
uniform float radius, moonRadius, spin;
uniform int region;
const mat2 turn = mat2(.819,.574,-.574,.819);

vec3 galaxy(vec3 v) {
  // Dust curtains viewed edge-on, looking along a warped stellar disc.

  vec3 axis = normalize(vec3(.17, .976, -.125));
  vec3 u = normalize(cross(axis, vec3(0.,0.,1.)));
  vec3 w = cross(u,axis);
  vec3 p = vec3(dot(v,u), dot(v,axis), dot(v,w));
  // Each octave winds an integer number of times around the stellar disc.
  // Derive the footprint from the ray rather than atan's discontinuity.
  float lod = log2(max(1e-5,length(dFdx(v))*512.));
  if(abs(p.y)>.79) {
    vec4 polar = texture2D(noiseMap,p.xz*.677);
    return vec3(.014,.03,.060)+vec3(.024,.048,.073)*polar.b;
  }
  float lon = atan(p.x, -p.z)*.15915494;
  float lat = p.y+.15*p.z;
  vec4 a = textureLod(noiseMap,vec2(lon*5.+.20,lat*.72),lod-.27);
  vec4 b = textureLod(noiseMap, vec2(6.,4.)*lon+turn*vec2(.404,lat*1.27)+.19*(a.xy-.5),lod+.5);
#ifdef ORBIT_LITE
  vec4 c = b, d = a;
#else
  vec4 c = textureLod(noiseMap, vec2(lon*22.+1.41,lat*3.8)+.23*(b.yx-.5)+a.xy*.17,lod+2.);
  vec4 d = textureLod(noiseMap, vec2(59.,41.)*lon+turn*vec2(4.65,lat*12.)+c.xy*.26,lod+3.84);
#endif
  float bulk = p.y -.155*(a.x-.5) + .092*(b.x-.5);
  float optical = bulk + .05*(c.x-.5) + .013*(d.x-.5);
  float veil = exp(-8.*abs(bulk));
  float strip = exp(-20.*abs(optical));
  float dust = a.y*.5 + b.y*.26 + c.y*.16 + d.y*.08 + c.z*.12 + d.z*.06;
  float lane = smoothstep(.31,.7,dust);
  float darkness = exp(-48.*abs(optical + .055*(b.g-.5) + .031*(d.r-.5))) * lane;
  float wisps = smoothstep(.22,.82, .46*a.r+.27*b.b+.17*c.r+.1*d.b);
  float luminous = (.24 + .96*wisps) * (veil*.36 + strip*.96);
  luminous *= (1.-.67*lane) * (1.-.98*darkness);
  float glints = max(0., textureLod(noiseMap,vec2(lon*33.,lat*5.6),lod+2.24).a-.62);
  vec3 cold = region==2?vec3(.12,.48,.48):vec3(.11,.29,.465);
  vec3 hot = region==1?vec3(.80,.27,.06):(region==2?vec3(.43,.25,.57):vec3(.47,.32,.25));
  vec3 light = mix(cold,hot, smoothstep(.30,.71,b.x*.25+a.r*.75));
  vec3 bg = vec3(.007,.015,.035) + vec3(.02,.054,.09) * (wisps+.33*c.g) * (.52+veil);
  bg += luminous * (light + vec3(.19,.24,.32)*glints);
  bg += .073*strip*lane*(1.-darkness)*vec3(.92,.62,.51);
  if(abs(p.y)>.64) {
    vec4 polar = textureLod(noiseMap,p.xz*.677,lod-.56);
    bg=mix(bg,vec3(.014,.03,.060)+vec3(.024,.048,.073)*polar.b,smoothstep(.64,.79,abs(p.y)));
  }
  if (region==7) bg += vec3(.19,.055,.31)*(.38+wisps)*(.4+.6*b.y);
  return bg;
}

vec3 surface(vec3 n, vec3 v, float limb) {
  vec3 x = normalize(cross(vec3(0.,1.,0.),axisOfGlobe));
  vec3 y = cross(axisOfGlobe,x);
  vec2 uv = vec2(dot(n,x*cos(spin)-axisOfGlobe*sin(spin)),dot(n,y))+vec2(seed,-seed*.71);
  vec4 macro = texture2D(noiseMap, uv*.67 + .21);
  vec4 ridge = texture2D(noiseMap, turn*uv*2.9 + .16*macro.rg);
  vec4 detail = texture2D(noiseMap, uv*14.3 + .22*ridge.gr);
  float rock = .54*macro.r + .18*ridge.g + .18*macro.b + .10*detail.b;
  float altitude = rock - sea;
  float land = smoothstep(-.007,.009,altitude);
  vec3 ocean = mix(water*.71,water*vec3(1.8,2.1,1.58),smoothstep(-.13,.01,altitude));
  vec3 soil = mix(shore, terrain, .45*macro.g+.23*ridge.g+.32*detail.b);
  soil = mix(soil,ice,smoothstep(.82,.98,abs(dot(n,y))+.14*ridge.g));

  // Two wind scales advect the cirrus field, with a second, detached cloud
  // layer and shadow sample. Frequencies above the pixel footprint mip out.
  vec2 flow = turn * uv * vec2(1.1,1.8) + spin*vec2(-.73,.12);
  vec4 wind = texture2D(noiseMap, .89*flow -.2 - .16*macro.gr);
  vec2 storm = flow + .21*wind.rg + .064*wind.gb + .024*ridge.rb;
  vec4 weather = texture2D(noiseMap, storm*1.87);
#ifdef ORBIT_LITE
  vec4 stratus = wind, cirrus = detail;
#else
  vec4 stratus = texture2D(noiseMap, turn*storm*6.18 + .04*weather.gr);
  vec4 cirrus = texture2D(noiseMap, storm*23.77 + .029*stratus.gb);
#endif
  float cloud = .42*weather.r + .16*stratus.r + .16*weather.b + .115*stratus.b + .095*cirrus.r + .05*cirrus.b;
  float cover = smoothstep(.474,.685,cloud);
  cover *= clouds;
  float shadow = .6*stratus.b + .4*weather.r;
  float day = smoothstep(-.46,.325,dot(n,sun));
  float edge = exp(-limb*9.);
  float insolation = min(1.,.115 + .98*day + .25*edge);
  vec3 waterLight = vec3(.45,.61,.83) * pow(max(0.,dot(reflect(v,n), sun)), 28.);
  vec3 albedo = mix(ocean + waterLight, soil, land) * (1.-.3*shadow);
  vec3 white = mix(vec3(.26,.385,.53),vec3(.936,.956,1.),.49*stratus.g + .51*cirrus.b);
  albedo = mix(albedo, white, .89*cover);
  vec3 rgb = albedo * insolation;
  rgb += vec3(.011,.021,.052) + air*.264*edge;

  // Small ports of light cluster near coasts on the night side.
  float city = smoothstep(.45,.815, (ridge.r+detail.r)*.5 + detail.g*.20) * exp(-abs(altitude)*10.);
  float street = smoothstep(.53,.945, texture2D(noiseMap, uv*3.48).a);
  vec3 glow = region==1?vec3(1.,.288,.086):vec3(1.,.71,.365);
  if(region!=2 && region!=3) rgb += glow * city * (street+.052) * (1.-day) * (1.-cover*.78) * land;
  return rgb;
}

float crater(vec2 uv,vec2 light) {
  float r = textureLod(noiseMap, (floor(uv)+.5)/512., 0.).a;
  vec2 dx = fract(uv)-.5 + .34*(fract(vec2(57.,16.)*r)-.5);
  float dist = length(dx);
  float edge = abs(dist-(.05+.25*r));
  return (.5-r)*.19*step(edge,.045) + (.31*dot(dx,light)-.01)*smoothstep(.0,.044,.044-edge);
}

vec3 satellite(vec3 v, vec3 center, float r) {
  float d = dot(v,center);
  vec3 n = normalize(v*(d-sqrt(max(0.,d*d+r*r-1.)))-center);
  vec3 x = normalize(cross(vec3(0.,1.,0.),center));
  vec3 y = cross(center,x);
  vec2 uv = vec2(dot(n,x),dot(n,y));
  vec2 light = vec2(dot(sun,x),dot(sun,y));
  vec4 rock = texture2D(noiseMap,.87*uv);
  float hill = rock.r*.48+rock.b*.28+texture2D(noiseMap,3.7*uv).b*.24;
  hill += crater(uv*2.7,light)+crater(uv*6.3,light)+crater(uv*13.,light);
  float day = smoothstep(-.25,.74,dot(n,sun));
  float rim = pow(max(0.,1.-max(0.,dot(-v,n))), 4.);
  return vec3(.013,.022,.036) + vec3(.79,.82,.895)*(day+.022)*hill + vec3(.37,.46,.57)*rim*day;
}

void main() {
  vec3 v = normalize(ray);
  float facing = dot(v,planet);
  float disc = sqrt(max(0.,1.-radius*radius));
  float h = radius>0. ? (disc-facing)/radius : 10.;
  float ds = distance(v,sun);
  float airDist = abs(h)*(.634/max(.1,radius));
  vec3 rgb;

#ifdef ORBIT_GLOBE
    #include <logdepthbuf_fragment>
    vec3 n = normalize(v*(facing-sqrt(max(0.,facing*facing+radius*radius-1.)))-planet);
    rgb = surface(n,v,airDist);
#else
    rgb = galaxy(v);
    if(dot(v,moon)>sqrt(1.-moonRadius*moonRadius)) rgb = satellite(v,moon,moonRadius);
    if(region==1 && dot(v,companion)>sqrt(1.-.033*.033)) rgb = satellite(v,companion,.033);
#endif

  float twilight = exp(-6.7*ds);
  float halo = exp(-airDist * (h<0.?39.:82.));
  float line = exp(-airDist * (h<0.?175.:530.));
  float optical = .32+.68*max(0.,dot(sun,normalize(v-disc*planet))*.55+.45);
  rgb += optical*(air*(halo + .27*exp(-airDist*17.)) + line*vec3(.72,.865,1.));
  rgb += twilight*halo*vec3(.87,.473,.188);
  rgb += twilight*vec3(.172,.112,.04);
  float haze = .42*exp(-10.*ds) + .47*exp(-27.*ds) + .94*exp(-73.*ds);
  float streak = .28*exp(-9.*ds - 450.*abs(v.y-sun.y));
  rgb += vec3(1.,.667,.305) * (haze + streak);
  rgb += vec3(1.,.884,.632)*(1.-smoothstep(.008,.011,ds))*smoothstep(-.002,.002,h);
  // Compress the atmosphere shoulder while retaining the white sun core.
  rgb = min(vec3(.63),rgb) + .37*(1.-exp(-2.55*max(rgb-.63,vec3(0.))));
  rgb += vec3(.58,.82,.955) * exp(-ds*110.);
  // Sub-byte dither to keep long gradients from banding on 8-bit displays.
  float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  gl_FragColor = blendedOut(rgb+grain/255.,1.);
}
`
