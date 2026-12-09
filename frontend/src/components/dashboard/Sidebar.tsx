import React, { useState, useEffect, useRef } from "react";
import {
  Users2,
  TrendingUp,
  User,
  X,
  ShoppingBag,
  ClipboardList,
  MessageSquare,
  Target,
  Calendar,
  Globe,
  GraduationCap,
  Microscope,
  Wallet,
  ChevronDown,
  ChevronLeft,
  Database,
  LockKeyhole,
  Building2,
  Grid3x3,
  Package,
  CreditCard,
  ClipboardCheck,
  BarChart3,
  Briefcase,
  CalendarDays,
  Sparkles,
  FileText,
} from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import useAdminAuth from "../../context/AdminAuthContext";
import logo from "../../assets/tran.png";
import { ORG, TEAL, bc, ba } from "../../utils/homeConstants";

/* ── Always-dark sidebar palette ─────────────────────── */
const SB = {
  bg:       "#0b1923",
  item:     "#0d1f2d",
  border:   "rgba(255,255,255,.07)",
  text:     "rgba(255,255,255,.75)",
  textMuted:"rgba(255,255,255,.35)",
  activeText: "#ffffff",
  activeBg: "rgba(232,98,26,.12)",
  activeBorder: ORG,
  hoverBg:  "rgba(255,255,255,.04)",
};

interface SidebarProps {
  isOpen?: boolean;
  onToggle: () => void;
  role: string;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  requiredPermission?: string;
  requireSuperAdmin?: boolean;
}

interface DropdownGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  items: NavItem[];
}

const EXPANDED_WIDTH = 288;
const COLLAPSED_WIDTH = 76;
const DRAG_THRESHOLD = 40;

const Sidebar: React.FC<SidebarProps> = ({ isOpen = true, onToggle }) => {
  const role = "admin";
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("adminSidebarCollapsed") === "1"; } catch { return false; }
  });
  const [flyout, setFlyout] = useState<string | null>(null);
  const location = useLocation();
  const adminAuth = useAdminAuth();
  const { user } = adminAuth;
  const navigate = useNavigate();

  useEffect(() => {
    try { localStorage.setItem("adminSidebarCollapsed", collapsed ? "1" : "0"); } catch { /* ignore */ }
  }, [collapsed]);

  const toggleDropdown = (id: string) => {
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const dragStartX = useRef<number | null>(null);
  const dragTriggered = useRef(false);
  const handleDragStart = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    dragTriggered.current = false;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const handleDragMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null || dragTriggered.current) return;
    const delta = e.clientX - dragStartX.current;
    if (!collapsed && delta < -DRAG_THRESHOLD) {
      setCollapsed(true);
      dragTriggered.current = true;
    } else if (collapsed && delta > DRAG_THRESHOLD) {
      setCollapsed(false);
      dragTriggered.current = true;
    }
  };
  const handleDragEnd = () => {
    dragStartX.current = null;
    dragTriggered.current = false;
  };

  const getNavlinks = (role: string): (NavItem | DropdownGroup)[] => {
    const basePath = `/${role}/dashboard`;
    return [
      { id: "dashboard",   label: "Dashboard Summary",          icon: TrendingUp,    path: basePath },
      { id: "ai-predictions", label: "AI Predictions",          icon: Sparkles,      path: `${basePath}/ai-predictions`, requireSuperAdmin: true },
      {
        id: "tenant-management", label: "Tenant Management", icon: Building2,
        items: [
          { id: "company-registers",       label: "Company Registers",         icon: ClipboardCheck, path: `${basePath}/company-registrations`,   requiredPermission: "company_registration_management" },
          { id: "modules-access",          label: "Modules & Access",          icon: Grid3x3,         path: `${basePath}/modules-access`,           requiredPermission: "module_access_management" },
          // Hidden for now, per explicit request — these three still run on
          // mock data (no real Plan CRUD / Subscription-Billing / Analytics
          // backend exists yet), so they stay out of the nav until that's
          // real. Routes themselves are untouched, just not linked to here.
          // { id: "subscription-plans",      label: "Subscription Plans",        icon: Package,         path: `${basePath}/subscription-plans`,       requiredPermission: "subscription_plan_management" },
          // { id: "subscriptions-payments",  label: "Subscriptions & Payments",  icon: CreditCard,      path: `${basePath}/subscriptions-payments`,   requiredPermission: "subscription_billing_management" },
          // { id: "platform-analytics",      label: "Platform Analytics",        icon: BarChart3,       path: `${basePath}/platform-analytics`,       requiredPermission: "platform_analytics_management" },
        ],
      },
      { id: "expense",     label: "Expense Management",         icon: ShoppingBag,   path: `${basePath}/expense`,        requiredPermission: "expense_management" },
      { id: "salary",      label: "Salary Management",          icon: Wallet,        path: `${basePath}/salary`,         requiredPermission: "salary_management" },
      { id: "employee",    label: "Employee Management",        icon: Users2,        path: `${basePath}/employee`,       requiredPermission: "employee_management" },
      { id: "sales-interns", label: "Sales Business Reporting", icon: GraduationCap, path: `${basePath}/sales-interns`,  requiredPermission: "sales_intern_management" },
      { id: "interns",     label: "Intern Management",          icon: GraduationCap, path: `${basePath}/interns`,        requiredPermission: "internship_management" },
      { id: "chat",        label: "Chat Management",            icon: MessageSquare, path: `${basePath}/chat`,           requiredPermission: "chat_management" },
      {
        id: "work-management", label: "Work Management", icon: Briefcase,
        items: [
          { id: "report",      label: "Report Management",       icon: ClipboardList, path: `${basePath}/report` },
          { id: "weekly-goals",label: "Weekly Goals Management", icon: Target,        path: `${basePath}/weekly-goals`,   requiredPermission: "weekly_management" },
          { id: "research",    label: "Research Management",     icon: Microscope,    path: `${basePath}/research`,       requiredPermission: "research_management" },
          { id: "meeting",     label: "Meeting Management",      icon: Calendar,      path: `${basePath}/meetings`,       requiredPermission: "meeting_management" },
          { id: "calendar",    label: "My Calendar",             icon: CalendarDays,  path: `${basePath}/calendar` },
        ],
      },
      { id: "hosted-web",  label: "Hosted Website Management",  icon: Globe,         path: `${basePath}/hosted-website`, requiredPermission: "hosted_website" },
      { id: "internships", label: "Internship Management",      icon: GraduationCap, path: `${basePath}/internships`,    requiredPermission: "internship_management" },
      { id: "password-locker", label: "Password Locker",        icon: LockKeyhole,   path: `${basePath}/password-locker` },
      { id: "document-studio", label: "Document Studio",        icon: FileText,      path: `${basePath}/document-studio`, requiredPermission: "document_studio_management" },
      { id: "permissions", label: "Permission Management",      icon: Users2,        path: `${basePath}/permissions`,    requireSuperAdmin: true },
      // { id: "data-export", label: "Data Export & Import",       icon: Database,      path: `${basePath}/data-export`,    requiredPermission: "data_export_management" },
    ];
  };

  const filterNavItems = (items: (NavItem | DropdownGroup)[]): (NavItem | DropdownGroup)[] => {
    return items
      .map((item) => {
        if ("items" in item) {
          const filteredItems = item.items.filter((subItem) => {
            if (subItem.requireSuperAdmin && !adminAuth.isSuperAdmin) return false;
            if (adminAuth.isSuperAdmin) return true;
            if (subItem.requiredPermission && !adminAuth.hasPermission(subItem.requiredPermission)) return false;
            return true;
          });
          if (filteredItems.length === 0) return null;
          return { ...item, items: filteredItems };
        }
        if (item.requireSuperAdmin && !adminAuth.isSuperAdmin) return null;
        if (adminAuth.isSuperAdmin) return item;
        if (item.requiredPermission && !adminAuth.hasPermission(item.requiredPermission)) return null;
        return item;
      })
      .filter((item): item is NavItem | DropdownGroup => item !== null);
  };

  const navlinks = filterNavItems(getNavlinks(role));

  useEffect(() => {
    const currentPath = location.pathname;
    for (const item of navlinks) {
      if ("items" in item) {
        const hasActiveChild = item.items.some((subItem) => currentPath === subItem.path);
        if (hasActiveChild) { setOpenDropdown(item.id); break; }
      }
    }
  }, [location.pathname]);

  const getProfileRoute = () => `/${role}/dashboard/profile/${user?.id}`;

  const displayName =
    user?.adminName || "Admin User";

  const displayEmail =
    user?.adminEmail || "admin@abytechhub.com";

  const isDropdownActive = (dropdown: DropdownGroup) =>
    dropdown.items.some((item) => location.pathname === item.path);

  const renderMenuItem = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.id}
        to={item.path}
        end
        title={collapsed ? item.label : undefined}
        style={({ isActive }) => ({
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          gap: collapsed ? 0 : 10,
          padding: collapsed ? "9px 0" : "9px 12px",
          borderRadius: 4,
          borderLeft: `3px solid ${isActive ? ORG : "transparent"}`,
          background: isActive ? SB.activeBg : "transparent",
          textDecoration: "none",
          transition: "all .15s",
        })}
        onClick={() => { if (window.innerWidth < 1024) onToggle(); }}
      >
        {({ isActive }) => (
          <>
            <div style={{
              width: 30, height: 30, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              background: isActive ? ORG : "rgba(255,255,255,.06)",
              transition: "background .15s",
            }}>
              <Icon size={14} color={isActive ? "#fff" : SB.text} />
            </div>
            {!collapsed && (
              <span style={{ ...ba(13, 500, { color: isActive ? SB.activeText : SB.text, letterSpacing: .3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }) }}>
                {item.label}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const renderDropdown = (dropdown: DropdownGroup) => {
    const Icon = dropdown.icon;
    const open = openDropdown === dropdown.id;
    const active = isDropdownActive(dropdown);
    const showFlyout = collapsed && flyout === dropdown.id;

    return (
      <div
        key={dropdown.id}
        style={{ position: "relative" }}
        onMouseEnter={() => { if (collapsed) setFlyout(dropdown.id); }}
        onMouseLeave={() => { if (collapsed) setFlyout(null); }}
      >
        <button
          onClick={() => { if (!collapsed) toggleDropdown(dropdown.id); }}
          title={collapsed ? dropdown.label : undefined}
          style={{
            width: "100%", display: "flex", alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: collapsed ? 0 : 10, padding: collapsed ? "9px 0" : "9px 12px", borderRadius: 4,
            borderLeft: `3px solid ${active ? ORG : "transparent"}`,
            background: active ? SB.activeBg : "transparent",
            cursor: "pointer", border: "none", transition: "all .15s",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: collapsed ? 0 : 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: active ? ORG : "rgba(255,255,255,.06)" }}>
              <Icon size={14} color={active ? "#fff" : SB.text} />
            </div>
            {!collapsed && <span style={{ ...ba(13, 500, { color: active ? SB.activeText : SB.text }) }}>{dropdown.label}</span>}
          </div>
          {!collapsed && (
            <ChevronDown size={13} color={SB.textMuted} style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .25s" }} />
          )}
        </button>

        {!collapsed && (
          <div style={{ overflow: "hidden", maxHeight: open ? 400 : 0, transition: "max-height .3s ease", marginLeft: 14, borderLeft: `1px solid ${SB.border}`, paddingLeft: 10 }}>
            {dropdown.items.map((item) => {
              const SubIcon = item.icon;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end
                  style={({ isActive }) => ({
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 10px", borderRadius: 4, margin: "2px 0",
                    background: isActive ? SB.activeBg : "transparent",
                    borderLeft: `2px solid ${isActive ? ORG : "transparent"}`,
                    textDecoration: "none", transition: "all .15s",
                  })}
                  onClick={() => { if (window.innerWidth < 1024) onToggle(); }}
                >
                  {({ isActive }) => (
                    <>
                      <SubIcon size={13} color={isActive ? ORG : SB.text} />
                      <span style={{ ...ba(12, 400, { color: isActive ? SB.activeText : SB.text }) }}>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        )}

        {showFlyout && (
          <div style={{
            position: "absolute", left: "100%", top: 0, marginLeft: 8, minWidth: 220,
            background: SB.item, border: `1px solid ${SB.border}`, borderRadius: 6,
            boxShadow: "0 10px 30px rgba(0,0,0,.4)", padding: 6, zIndex: 60,
          }}>
            <div style={{ padding: "6px 10px 8px", ...bc(10, 700, { color: SB.textMuted, letterSpacing: 2, textTransform: "uppercase" }) }}>
              {dropdown.label}
            </div>
            {dropdown.items.map((item) => {
              const SubIcon = item.icon;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end
                  style={({ isActive }) => ({
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 10px", borderRadius: 4, margin: "2px 0",
                    background: isActive ? SB.activeBg : "transparent",
                    textDecoration: "none", transition: "all .15s",
                  })}
                  onClick={() => { setFlyout(null); if (window.innerWidth < 1024) onToggle(); }}
                >
                  {({ isActive }) => (
                    <>
                      <SubIcon size={13} color={isActive ? ORG : SB.text} />
                      <span style={{ ...ba(12, 400, { color: isActive ? SB.activeText : SB.text, whiteSpace: "nowrap" }) }}>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={onToggle} />
      )}

      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 min-h-screen flex flex-col z-50 lg:relative ${isOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
        style={{
          background: SB.bg, borderRight: `1px solid ${SB.border}`, position: "relative",
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          transition: "width .32s cubic-bezier(0.4,0,0.2,1), transform .3s ease",
        }}
      >
        {/* Drag handle — push left to collapse, pull right to expand */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          title={collapsed ? "Drag right to expand" : "Drag left to collapse"}
          className="hidden lg:block"
          style={{ position: "absolute", top: 0, bottom: 0, right: -4, width: 8, cursor: "col-resize", zIndex: 10, touchAction: "none" }}
        />

        {/* Collapse/expand toggle button */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:flex"
          style={{
            position: "absolute", top: 78, right: -12, width: 24, height: 24, borderRadius: "50%",
            background: SB.bg, border: `1px solid ${SB.border}`, alignItems: "center", justifyContent: "center",
            cursor: "pointer", zIndex: 11, boxShadow: "0 2px 8px rgba(0,0,0,.35)", padding: 0,
          }}
        >
          <ChevronLeft size={13} color={SB.text} style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform .3s ease" }} />
        </button>

        {/* Logo header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between", padding: collapsed ? "14px 8px" : "14px 16px", borderBottom: `1px solid ${SB.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <img src={logo} alt="AbyTech" style={{ width: 48, height: 48, borderRadius: 4, objectFit: "contain", flexShrink: 0 }} />
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ ...bc(13, 700, { color: "#fff", letterSpacing: 1 }) }}>ABYTECH-HUB</div>
                <div style={{ ...bc(9, 600, { color: ORG, letterSpacing: 3, textTransform: "uppercase" }) }}>Admin Portal</div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={onToggle}
              className="lg:hidden"
              style={{ padding: 4, borderRadius: 4, background: "rgba(255,255,255,.06)", border: "none", cursor: "pointer" }}
            >
              <X size={14} color={SB.text} />
            </button>
          )}
        </div>

        {/* Section label */}
        {!collapsed && (
          <div style={{ padding: "14px 16px 6px", ...bc(9, 700, { color: SB.textMuted, letterSpacing: 4, textTransform: "uppercase" }) }}>
            Navigation
          </div>
        )}

        {/* Nav items */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden" style={{ padding: collapsed ? "12px 8px" : "0 8px 12px" }}>
          <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {navlinks.length > 0 ? (
              navlinks.map((item) =>
                "items" in item ? renderDropdown(item) : renderMenuItem(item)
              )
            ) : !collapsed ? (
              <div style={{ textAlign: "center", padding: "16px 0", ...ba(12, 400, { color: SB.textMuted }) }}>
                No menu items available
              </div>
            ) : null}
          </nav>
        </div>

        {/* User footer */}
        <div
          onClick={() => navigate(getProfileRoute())}
          style={{ padding: "10px 12px", borderTop: `1px solid ${SB.border}`, cursor: "pointer" }}
        >
          <div style={{
            display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 10, padding: collapsed ? "10px 0" : "10px 12px", borderRadius: 4,
            background: "rgba(232,98,26,.08)", border: `1px solid rgba(232,98,26,.2)`,
            transition: "background .15s",
          }}
            title={collapsed ? `${displayName} · ${displayEmail}` : undefined}
          >
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: ORG, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <User size={15} color="#fff" />
            </div>
            {!collapsed && (
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...ba(12, 600, { color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }) }}>{displayName}</div>
                <div style={{ ...ba(10, 400, { color: "rgba(232,98,26,.8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }) }}>{displayEmail}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
