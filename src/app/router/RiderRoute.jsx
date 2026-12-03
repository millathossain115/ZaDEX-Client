import { Navigate } from 'react-router-dom';
import { RouteGateLoader } from '@/shared/ui';
import useAuth from '@/shared/hooks/useAuth';
import useUserRole from '@/shared/hooks/useUserRole';

const RiderRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const [userData, isRoleLoading] = useUserRole();

    if (loading || isRoleLoading) {
        return <RouteGateLoader />;
    }

    if (user && userData?.role === 'rider') {
        return children;
    }

    return <Navigate to={user ? '/dashboard' : '/login'} replace />;
};

export default RiderRoute;
