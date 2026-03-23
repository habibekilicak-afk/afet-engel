"use client";

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { AfetzedeVerisi, EngelGrubu } from '../types';

interface AdminChartsProps {
  cagrilar: AfetzedeVerisi[];
}

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#64748b'];

export default function AdminCharts({ cagrilar }: AdminChartsProps) {
  // Engel grubuna göre sayıları hesapla
  const stats = Object.values(EngelGrubu).map(grup => {
    const count = cagrilar.filter(c => c.engelGrubu === grup).length;
    return { name: grup, value: count };
  }).filter(s => s.value > 0);

  // Aciliyet dağılımı
  const aciliyetData = [
    { name: 'Kritik (7-10)', value: cagrilar.filter(c => !c.isPreDisaster && c.aciliyetSkoru >= 7).length, color: '#ef4444' },
    { name: 'Orta (4-6)', value: cagrilar.filter(c => !c.isPreDisaster && c.aciliyetSkoru >= 4 && c.aciliyetSkoru < 7).length, color: '#f59e0b' },
    { name: 'Düşük (1-3)', value: cagrilar.filter(c => !c.isPreDisaster && c.aciliyetSkoru > 0 && c.aciliyetSkoru < 4).length, color: '#10b981' },
    { name: 'Hassas Nüfus (VPR)', value: cagrilar.filter(c => c.isPreDisaster || c.durum === 'Ön Kayıtlı').length, color: '#3b82f6' },
  ].filter(s => s.value > 0);

  // Elektrik bağımlılığı ve Mobilite
  const mobilityData = [
    { name: 'Yürüyebiliyor', value: cagrilar.filter(c => c.mobilityStatus === 'WALKING').length },
    { name: 'T. Sandalye', value: cagrilar.filter(c => c.mobilityStatus === 'WHEELCHAIR').length },
    { name: 'Yatağa Bağımlı', value: cagrilar.filter(c => c.mobilityStatus === 'BEDBOUND').length },
  ].filter(s => s.value > 0);

  const electricityData = [
    { name: 'Elektrik Gerekli', value: cagrilar.filter(c => c.electricityRequired).length, color: '#f59e0b' },
    { name: 'Gerekli Değil', value: cagrilar.filter(c => !c.electricityRequired).length, color: '#cbd5e1' },
  ];

  return (
    <div className="space-y-6 mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engel Grubu Dağılımı (Pie Chart) */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-200/60 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
            Engel Grubu Dağılımı
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Aciliyet Durumu (Bar Chart) */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-200/60 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            Aciliyet Dağılımı
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aciliyetData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {aciliyetData.map((entry, index) => (
                    <Cell key={`cell-bar-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* VPR Özel: Mobilite ve Enerji */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-200/60 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          VPR Kritik Göstergeler (Enerji & Mobilite)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-[250px]">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 text-center">Mobilite Durumu</p>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={mobilityData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                  {mobilityData.map((entry, index) => (
                    <Cell key={`cell-m-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="h-[250px]">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 text-center">Elektrik Bağımlılığı</p>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={electricityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} tick={{ fontSize: 10 }} />
                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {electricityData.map((entry, index) => (
                    <Cell key={`cell-e-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
