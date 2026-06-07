"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR=(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI=[
  {name:"createPlan",type:"function",stateMutability:"nonpayable",inputs:[{name:"name",type:"string"},{name:"desc",type:"string"},{name:"price",type:"uint256"},{name:"durationDays",type:"uint256"}],outputs:[]},
  {name:"subscribe",type:"function",stateMutability:"payable",inputs:[{name:"planId",type:"uint256"}],outputs:[]},
  {name:"isSubscribed",type:"function",stateMutability:"view",inputs:[{name:"planId",type:"uint256"},{name:"user",type:"address"}],outputs:[{type:"bool"}]},
  {name:"getPlan",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple",components:[{name:"creator",type:"address"},{name:"name",type:"string"},{name:"description",type:"string"},{name:"price",type:"uint256"},{name:"duration",type:"uint256"},{name:"active",type:"bool"},{name:"subscriberCount",type:"uint256"}]}]},
  {name:"getMySubs",type:"function",stateMutability:"view",inputs:[{name:"user",type:"address"}],outputs:[{type:"tuple[]",components:[{name:"subscriber",type:"address"},{name:"planId",type:"uint256"},{name:"expiresAt",type:"uint256"},{name:"active",type:"bool"}]}]},
  {name:"totalPlans",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
] as const;
const fmt=(a:string)=>`${a.slice(0,6)}...${a.slice(-4)}`;
export default function App(){
  const {address,isConnected}=useAccount();
  const [tab,setTab]=useState<"plans"|"create">("plans");
  const [viewId,setViewId]=useState("0");
  const {data:total,refetch:rTotal}=useReadContract({address:ADDR,abi:ABI,functionName:"totalPlans"});
  const {data:plan,refetch:rPlan}=useReadContract({address:ADDR,abi:ABI,functionName:"getPlan",args:[BigInt(viewId||"0")]});
  const {data:isSub,refetch:rSub}=useReadContract({address:ADDR,abi:ABI,functionName:"isSubscribed",args:plan&&address?[BigInt(viewId),address]:undefined,query:{enabled:!!plan&&!!address}});
  const {data:mySubs,refetch:rMySubs}=useReadContract({address:ADDR,abi:ABI,functionName:"getMySubs",args:address?[address]:undefined,query:{enabled:!!address}});
  const [form,setForm]=useState({name:"",desc:"",price:"5",days:"30"});
  const {writeContract,data:txHash,isPending,reset}=useWriteContract();
  const {isSuccess,isLoading:isConfirming}=useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rPlan();rSub();rMySubs();reset();setForm({name:"",desc:"",price:"5",days:"30"});setTab("plans");},[isSuccess]);// eslint-disable-line
  const busy=isPending||isConfirming;
  return(
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🔄</span><span className="font-bold text-lg">Arc Subscription</span><span className="text-xs bg-teal-500/20 text-teal-400 border border-teal-500/30 px-2 py-0.5 rounded-full">{total?.toString()??"0"} plans</span></div>
        <ConnectButton/>
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-teal-400 to-cyan-500 bg-clip-text text-transparent">Subscriptions 🔄</h1><p className="text-gray-400 text-sm mt-1">Recurring USDC payments on Arc</p></div>
        {busy&&<div className="text-center text-sm text-teal-400 bg-teal-500/10 border border-teal-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="flex gap-2">{(["plans","create"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-teal-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Create Plan":"Browse Plans"}</button>)}</div>
        {tab==="create"&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          {[["name","Plan Name","Pro Plan"],["desc","Description","Access to all features"]].map(([k,l,p])=>(
            <div key={k} className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">{l}</label><input value={(form as any)[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} placeholder={p} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500"/></div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Price (USDC)</label><input value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-teal-500"/></div>
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Duration (days)</label><div className="flex gap-1">{["7","30","90","365"].map(d=><button key={d} onClick={()=>setForm(f=>({...f,days:d}))} className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${form.days===d?"bg-teal-500 border-teal-500 text-black":"bg-gray-800 border-gray-700 text-gray-400"}`}>{d}d</button>)}</div></div>
          </div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createPlan",args:[form.name,form.desc,parseEther(form.price||"0"),BigInt(form.days||"1")]})} disabled={!isConnected||busy||!form.name} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"Create Plan 🔄"}</button>
        </div>}
        {tab==="plans"&&<div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Plan ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500"/>
          {plan&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><div><h3 className="font-bold text-lg">{plan.name}</h3><p className="text-xs text-gray-500">by {fmt(plan.creator)}</p></div><span className="text-xs bg-teal-500/20 text-teal-400 border border-teal-500/30 px-2 py-1 rounded-full">{plan.subscriberCount.toString()} subs</span></div>
            <p className="text-sm text-gray-400">{plan.description}</p>
            <div className="flex justify-between text-sm"><span className="text-gray-400">Price</span><span className="font-bold text-teal-400">{formatEther(plan.price)} USDC / {Number(plan.duration)/86400}d</span></div>
            {isSub?<div className="text-center text-green-400 font-semibold py-2">✅ Active Subscription</div>:
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"subscribe",args:[BigInt(viewId)],value:plan.price})} disabled={!isConnected||busy} className="w-full py-3 bg-teal-500 text-black font-bold rounded-xl hover:bg-teal-400 disabled:opacity-40">{busy?"...":"Subscribe — "+formatEther(plan.price)+" USDC"}</button>}
          </div>}
          {mySubs&&mySubs.length>0&&<div className="space-y-2"><h2 className="text-xs text-gray-500 uppercase tracking-widest">My Subscriptions</h2>
            {mySubs.map((s,i)=><div key={i} className={`flex justify-between items-center bg-gray-900 border rounded-xl px-4 py-3 ${s.expiresAt>BigInt(Math.floor(Date.now()/1000))?"border-teal-500/30":"border-gray-800 opacity-50"}`}><span className="text-sm">Plan #{s.planId.toString()}</span><span className={`text-xs font-semibold ${s.expiresAt>BigInt(Math.floor(Date.now()/1000))?"text-green-400":"text-gray-500"}`}>{s.expiresAt>BigInt(Math.floor(Date.now()/1000))?"Active":"Expired"}</span></div>)}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
