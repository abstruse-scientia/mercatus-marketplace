import { Outlet, NavLink } from "react-router-dom";

const AccountLayout = () => {
  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5 space-y-6">
        
        {/* Header Section */}
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
            My Account
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your profile and addresses.
          </p>
        </div>

        {/* Editorial Underline Tabs */}
        <nav className="flex items-center gap-6 md:gap-8 text-xs font-bold tracking-wider uppercase">
          <NavLink
            to="/account/profile"
            className={({ isActive }) =>
              `pb-3 border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`
            }
          >
            Profile
          </NavLink>
          <NavLink
            to="/account/addresses"
            className={({ isActive }) =>
              `pb-3 border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`
            }
          >
            Addresses
          </NavLink>
        </nav>

        {/* Content Area */}
        <div className="w-full">
          <Outlet />
        </div>
        
      </div>
    </div>
  );
};

export default AccountLayout;
