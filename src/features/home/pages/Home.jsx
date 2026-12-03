import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Banner from '@/features/home/components/Banner';
import BecomeMerchant from '@/features/home/components/BecomeMerchant';
import Brands from '@/features/home/components/Brands';
import FAQ from '@/features/home/components/FAQ';
import Services from '@/features/home/components/Services';
import WorkProcess from '@/features/home/components/WorkProcess';
import usePageMeta from '@/shared/hooks/usePageMeta';

const Home = () => {
    const location = useLocation();
    usePageMeta({
        title: 'ZaDex — Door-to-Door Parcel Delivery & Tracking in Bangladesh',
        description: 'Fast, reliable door-to-door parcel delivery, instant fare calculator, and live shipment tracking across all 64 districts in Bangladesh.',
        path: '/',
    });

    useEffect(() => {
        if (location.hash) {
            const el = document.querySelector(location.hash);
            if (el) {
                setTimeout(() => {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
        }
    }, [location]);

    return (
        <div className="bg-[#F6F7F7] min-h-screen">
            <Banner />
            <Brands />
            <WorkProcess />
            <Services />
            <BecomeMerchant />
            <FAQ />
        </div>
    );
};

export default Home;
