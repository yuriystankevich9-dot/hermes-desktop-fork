import {createContext,useContext} from 'react'
import {useI18n} from '@/i18n'
export const Column20=createContext<null|{index:number,count:number,focused:boolean,close:()=>void}>(null)
export function CloseColumn20(){
 const column=useContext(Column20)
 const {locale}=useI18n()
 if(!column)return null
 const label=(locale==='ru'?'Закрыть колонку ':'Close column ')+(column.index+1)
 return <button type="button" className="fork-close-column" data-close-column={column.index} aria-label={label} title={label} disabled={column.count===1}
   onClick={e=>{e.stopPropagation();column.close()}}>×</button>
}
