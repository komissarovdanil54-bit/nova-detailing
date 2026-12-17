import {PerspectiveCamera} from 'three'

export type Shot = [angle:number, rise:number, span:number, height:number, centerX?:number, centerZ?:number, distance?:number]
export const heroShot:Shot = [.66,.088,5.24,.67,.10,0,8.6]
export function compose(camera:PerspectiveCamera,aspect:number,[angle,rise,span,h,x=0,z=0,d=7]:Shot){
  camera.aspect=aspect
  camera.fov=360/Math.PI*Math.atan(span/(2*d*aspect))
  camera.position.set(x+Math.sin(angle)*d,h+rise*d,z-Math.cos(angle)*d)
  camera.lookAt(x,h,z)
  camera.updateProjectionMatrix()
}
