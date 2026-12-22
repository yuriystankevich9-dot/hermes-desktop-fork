type Route={source?:string;index:number;count:number;group:string;owner:string|null}
export function routeForkPreview(owner:string|null,focused:string|null,index?:number):Route|null
export function closeForkPreview():void
export function mountForkPreview(route:Route,id:string,close:(key:string)=>void):void
export function getForkPreview():null|(Route & {id:string})
export function createPreviewWindowSizing(workArea:(b:Electron.Rectangle)=>Electron.Rectangle):{set:(w:unknown,extra:number)=>boolean;original:(w:unknown)=>Electron.Rectangle|undefined}

export function subscribeForkPreview(fn:()=>void):()=>void
