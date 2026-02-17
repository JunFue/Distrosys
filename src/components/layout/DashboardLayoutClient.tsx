'use client'

import React, { useState } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'

interface DashboardLayoutClientProps {
  user: any
  profile: any
  children: React.ReactNode
}

export default function DashboardLayoutClient({ user, profile, children }: DashboardLayoutClientProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-gray-100 font-sans text-gray-900">
      <Sidebar 
        user={user} 
        role={profile?.role || 'staff'} 
        warehouseId={profile?.assigned_warehouse_id} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="flex-1 overflow-auto p-4 md:p-8">
           <div className="max-w-6xl mx-auto">
             {children}
           </div>
        </main>
      </div>
    </div>
  )
}
