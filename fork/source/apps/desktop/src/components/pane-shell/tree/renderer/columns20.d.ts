import type {ReactNode} from 'react'
export function useColumns20(group:string,shown:readonly string[],active:string,activate:(id:string)=>void,disabled:boolean):{
 menu:ReactNode;overlay:ReactNode;enabled:boolean;focus:number;close:(index:number)=>void;pick:(index:number)=>void;box:(id:number,body:ReactNode)=>ReactNode;multi:boolean;tabs:string[]
}
