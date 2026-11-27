"use client";
import {createContext,useContext,type ReactNode} from 'react';
import type {LayoutUser} from '@/components/layout/types';
import type {NavLinkItem} from '@/lib/layout/navigation';
type PlatformState={user:LayoutUser|null;isAdmin:boolean;footerLinks:NavLinkItem[]};
const Context=createContext<PlatformState>({user:null,isAdmin:false,footerLinks:[]});
export function ClassicsPlatformProvider({children,...state}:PlatformState&{children:ReactNode}){return <Context.Provider value={state}>{children}</Context.Provider>;}
export function useClassicsPlatform(){return useContext(Context);}
