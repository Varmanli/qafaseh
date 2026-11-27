import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {act,createElement,Fragment} from 'react';
import ThemeProvider,{useTheme} from '../../components/ThemeProvider';
import {ClassicsWorld} from '../../components/classics/World';

test('central theme persists across world navigation and updates the literary tokens',async()=>{
 const {JSDOM}=createRequire(import.meta.url)('jsdom') as {JSDOM:new(html:string,options:{url:string})=>{window:Window & typeof globalThis}};
 const dom=new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',{url:'http://localhost:3100'});
 const names=['window','document','navigator','HTMLElement','Node','localStorage','IS_REACT_ACT_ENVIRONMENT'];
 const previous=new Map(names.map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));
 for(const [name,value] of Object.entries({window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,localStorage:dom.window.localStorage,IS_REACT_ACT_ENVIRONMENT:true}))Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
 dom.window.localStorage.setItem('theme','light');
 const {createRoot}=await import('react-dom/client');
 const root=createRoot(dom.window.document.getElementById('root')!);
 function Control(){const {resolvedTheme,setTheme}=useTheme();return createElement('button',{onClick:()=>setTheme(resolvedTheme==='light'?'dark':'light')},resolvedTheme);}
 const tree=(inside:boolean)=>createElement(ThemeProvider,null,createElement(Fragment,null,createElement(Control),inside?createElement(ClassicsWorld,null,'روایت'):createElement('main',null,'قفسه')));
 try{
  await act(async()=>root.render(tree(true)));
  assert.equal(dom.window.document.querySelector('.classics-world')?.getAttribute('data-theme'),'light');
  await act(async()=>dom.window.document.querySelector('button')!.click());
  assert.equal(dom.window.document.querySelector('.classics-world')?.getAttribute('data-theme'),'dark');
  assert.equal(dom.window.document.documentElement.classList.contains('dark'),true);
  assert.equal(dom.window.localStorage.getItem('theme'),'dark');
  await act(async()=>root.render(tree(false)));
  await act(async()=>root.render(tree(true)));
  assert.equal(dom.window.document.querySelector('.classics-world')?.getAttribute('data-theme'),'dark');
  assert.deepEqual(Object.keys(dom.window.localStorage),['theme']);
 }finally{await act(async()=>root.unmount());dom.window.close();for(const name of names){const descriptor=previous.get(name);if(descriptor)Object.defineProperty(globalThis,name,descriptor);else Reflect.deleteProperty(globalThis,name);}}
});
