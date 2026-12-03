import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import AuthLayout from "@/app/layouts/AuthLayout";
import DashboardLayout from "@/app/layouts/DashboardLayout";
import RootLayout from "@/app/layouts/RootLayout";
import AdminRoute from "./AdminRoute";
import PrivateRoute from "./PrivateRoute";

const Home = lazy(() => import("@/features/home/pages/Home"));
const Coverage = lazy(() => import("@/features/home/components/Coverage"));
const PricingCalculator = lazy(() => import("@/features/home/components/PricingCalculator"));
const AboutUs = lazy(() => import("@/features/home/components/AboutUs"));
const BeARider = lazy(() => import("@/features/rider/pages/BeARider"));
const AddParcel = lazy(() => import("@/features/parcels/pages/AddParcel"));

const Login = lazy(() => import("@/features/auth/pages/Login"));
const Register = lazy(() => import("@/features/auth/pages/Register"));

const DashboardIndex = lazy(() => import("@/features/dashboard/pages/DashboardIndex"));
const MyProfile = lazy(() => import("@/features/dashboard/pages/MyProfile"));
const Payment = lazy(() => import("@/features/dashboard/pages/Payment/Payment"));
const PaymentHistory = lazy(() => import("@/features/dashboard/pages/Payment/PaymentHistory"));
const Balance = lazy(() => import("@/features/dashboard/pages/Balance"));
const ViewParcel = lazy(() => import("@/features/dashboard/pages/ViewParcel"));
const Trackparcel = lazy(() => import("@/features/dashboard/pages/Trackparcel"));
const RiderOverview = lazy(() => import("@/features/dashboard/pages/RiderOverview"));
const RiderDeliveryList = lazy(() => import("@/features/dashboard/pages/RiderDeliveryList"));
const RiderOngoingTasks = lazy(() => import("@/features/dashboard/pages/RiderOngoingTasks"));
const RiderCompleted = lazy(() => import("@/features/dashboard/pages/RiderCompleted"));
const RiderEarnings = lazy(() => import("@/features/dashboard/pages/RiderEarnings"));
const RiderMyReviews = lazy(() => import("@/features/dashboard/pages/RiderMyReviews"));

const AdminStatistics = lazy(() => import("@/features/dashboard/pages/AdminStatistics"));
const AllParcels = lazy(() => import("@/features/dashboard/pages/AllParcels"));
const AssignParcels = lazy(() => import("@/features/dashboard/pages/AssignParcels"));
const AdminPaymentLogs = lazy(() => import("@/features/dashboard/pages/AdminPaymentLogs"));
const ManageRiders = lazy(() => import("@/features/dashboard/pages/ManageRiders"));
const RiderReviews = lazy(() => import("@/features/dashboard/pages/RiderReviews"));
const PendingRider = lazy(() => import("@/features/dashboard/pages/PendingRider"));
const ActiveRider = lazy(() => import("@/features/dashboard/pages/ActiveRider"));
const ManageUsers = lazy(() => import("@/features/dashboard/pages/ManageUsers"));
const ErrorPage = lazy(() => import("@/features/error/pages/ErrorPage"));

const withSuspense = (element) => (
    <Suspense
        fallback={
            <div className="min-h-[50vh] flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-gray-200 border-t-[#03373D] rounded-full animate-spin" />
            </div>
        }
    >
        {element}
    </Suspense>
);

export const router = createBrowserRouter([
    {
        path: "/",
        Component: RootLayout,
        handle: { title: "Home" },
        children: [
            {
                index: true,
                element: withSuspense(<Home />),
                handle: { title: "Home" }
            },
            {
                path: "coverage",
                element: withSuspense(<Coverage />),
                handle: { title: "Coverage" }
            },
            {
                path: "pricing",
                element: withSuspense(<PricingCalculator />),
                handle: { title: "Pricing" }
            },
            {
                path: "about",
                element: withSuspense(<AboutUs />),
                handle: { title: "About Us" }
            },
            {
                path: "rider",
                element: withSuspense(<PrivateRoute><BeARider /></PrivateRoute>),
                handle: { title: "Become a Rider" }
            },
            {
                path: "add-parcel",
                element: withSuspense(<PrivateRoute><AddParcel /></PrivateRoute>),
                handle: { title: "Add Parcel" }
            }
        ]
    },
    {
        path: "dashboard",
        element: <DashboardLayout />,
        handle: { title: "Dashboard" },
        children: [
            {
                index: true,
                element: withSuspense(<DashboardIndex />),
                handle: { title: "Dashboard" }
            },
            {
                path: "add-parcel",
                element: withSuspense(<AddParcel />),
                handle: { title: "Add Parcel" }
            },
            {
                path: "profile",
                element: withSuspense(<MyProfile />),
                handle: { title: "My Profile" }
            },
            {
                path: "payment/:id",
                element: withSuspense(<Payment />),
                handle: { title: "Payment" }
            },
            {
                path: "payment-history",
                element: withSuspense(<PaymentHistory />),
                handle: { title: "Payment History" }
            },
            {
                path: "balance",
                element: withSuspense(<Balance />),
                handle: { title: "My Balance" }
            },
            {
                path: "view/:id",
                element: withSuspense(<ViewParcel />),
                handle: { title: "View Parcel" }
            },
            {
                path: "track",
                element: withSuspense(<Trackparcel />),
                handle: { title: "Track Parcel" }
            },
            {
                path: "rider-overview",
                element: withSuspense(<RiderOverview />),
                handle: { title: "Rider Overview" }
            },
            {
                path: "delivery-list",
                element: withSuspense(<RiderDeliveryList />),
                handle: { title: "Delivery List" }
            },
            {
                path: "ongoing-tasks",
                element: withSuspense(<RiderOngoingTasks />),
                handle: { title: "Ongoing Tasks" }
            },
            {
                path: "completed",
                element: withSuspense(<RiderCompleted />),
                handle: { title: "Completed Deliveries" }
            },
            {
                path: "earnings",
                element: withSuspense(<RiderEarnings />),
                handle: { title: "Rider Earnings" }
            },
            {
                path: "my-reviews",
                element: withSuspense(<RiderMyReviews />),
                handle: { title: "My Reviews" }
            },

            // ===== ADMIN-ONLY ROUTES =====
            {
                path: "statistics",
                element: withSuspense(<AdminRoute><AdminStatistics /></AdminRoute>),
                handle: { title: "Admin Statistics" }
            },
            {
                path: "all-parcels",
                element: withSuspense(<AdminRoute><AllParcels /></AdminRoute>),
                handle: { title: "All Parcels" }
            },
            {
                path: "assign-parcels",
                element: withSuspense(<AdminRoute><AssignParcels /></AdminRoute>),
                handle: { title: "Assign Parcels" }
            },
            {
                path: "payment-logs",
                element: withSuspense(<AdminRoute><AdminPaymentLogs /></AdminRoute>),
                handle: { title: "Payment Logs" }
            },
            {
                path: "manage-riders",
                element: withSuspense(<AdminRoute><ManageRiders /></AdminRoute>),
                handle: { title: "Manage Riders" }
            },
            {
                path: "rider-reviews",
                element: withSuspense(<AdminRoute><RiderReviews /></AdminRoute>),
                handle: { title: "Rider Reviews" }
            },
            // Legacy routes (still protected)
            {
                path: "pending-rider",
                element: withSuspense(<AdminRoute><PendingRider /></AdminRoute>),
                handle: { title: "Pending Riders" }
            },
            {
                path: "active-rider",
                element: withSuspense(<AdminRoute><ActiveRider /></AdminRoute>),
                handle: { title: "Active Riders" }
            },
            {
                path: "manage-users",
                element: withSuspense(<AdminRoute><ManageUsers /></AdminRoute>),
                handle: { title: "Manage Users" }
            }
        ]
    },
    {
        path: "/",
        Component: AuthLayout,
        handle: { title: "Authentication" },
        children: [
            {
                path: "login",
                element: withSuspense(<Login />),
                handle: { title: "Login" }
            },
            {
                path: "register",
                element: withSuspense(<Register />),
                handle: { title: "Register" }
            }
        ]
    },
    {
        path: "*",
        element: withSuspense(<ErrorPage />),
        handle: { title: "Page Not Found" }
    }
]);
