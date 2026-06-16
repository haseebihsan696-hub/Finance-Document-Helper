import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  BarChart, 
  FileText, 
  History, 
  Upload, 
  Wallet,
  Settings,
  HelpCircle
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const mainNavigation = [
    { title: "Workspace", path: "/", icon: FileText },
    { title: "History", path: "/history", icon: History },
    { title: "Analytics", path: "/analytics", icon: BarChart },
  ];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-border bg-sidebar">
          <SidebarHeader className="p-4">
            <div className="flex items-center gap-2 px-2 text-sidebar-foreground">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Wallet className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold leading-none tracking-tight">Finance AI</span>
                <span className="text-[10px] text-sidebar-foreground/70">Intelligence Assistant</span>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Menu</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {mainNavigation.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.path || (item.path !== "/" && location.startsWith(item.path))}
                        tooltip={item.title}
                      >
                        <Link href={item.path} className="flex items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4">
            <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild tooltip="Settings">
                      <div className="flex items-center gap-2 cursor-not-allowed opacity-50">
                        <Settings className="h-4 w-4" />
                        <span>Settings</span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild tooltip="Help & Support">
                      <div className="flex items-center gap-2 cursor-not-allowed opacity-50">
                        <HelpCircle className="h-4 w-4" />
                        <span>Help & Support</span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
