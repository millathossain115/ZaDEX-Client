import { useEffect, useState } from 'react';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { MyProfileLoader } from '@/shared/ui';

const DISTRICTS = [
    'Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Sylhet', 'Rangpur', 'Barishal', 'Mymensingh',
    'Gazipur', 'Narayanganj', 'Cumilla', 'Bogura', "Cox's Bazar", 'Jashore', 'Dinajpur',
    'Tangail', 'Brahmanbaria', 'Narsingdi', 'Faridpur', 'Pabna', 'Noakhali', 'Kushtia',
].sort();

const MyProfile = () => {
    const { user, loading: authLoading, updateUserProfile } = useAuth();
    const axiosSecure = useAxiosSecure();

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState({ type: '', text: '' });

    const [displayName, setDisplayName] = useState('');
    const [photoURL, setPhotoURL] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [district, setDistrict] = useState('');

    const [serverProfile, setServerProfile] = useState(null);
    const [isProfileLoading, setIsProfileLoading] = useState(true);

    const [photoPreview, setPhotoPreview] = useState('');
    const [imageFile, setImageFile] = useState(null);

    useEffect(() => {
        if (authLoading) return;

        if (!user?.email) {
            setIsProfileLoading(false);
            return;
        }

        let isMounted = true;
        setIsProfileLoading(true);
        setDisplayName(user.displayName || '');
        setPhotoURL(user.photoURL || '');
        setPhotoPreview(user.photoURL || '');

        axiosSecure.get(`/users/profile?email=${user.email}`)
            .then((res) => {
                if (isMounted && res.data) {
                    setServerProfile(res.data);
                    setPhone(res.data.phone || '');
                    setAddress(res.data.address || '');
                    setCity(res.data.city || '');
                    setDistrict(res.data.district || '');
                }
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) setIsProfileLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [authLoading, user, axiosSecure]);

    const handleCancel = () => {
        setDisplayName(user?.displayName || '');
        setPhotoURL(user?.photoURL || '');
        setPhotoPreview(user?.photoURL || '');
        setImageFile(null);
        setPhone(serverProfile?.phone || '');
        setAddress(serverProfile?.address || '');
        setCity(serverProfile?.city || '');
        setDistrict(serverProfile?.district || '');
        setIsEditing(false);
        setSaveMessage({ type: '', text: '' });
    };

    const handleSave = async () => {
        setIsSaving(true);
        setSaveMessage({ type: '', text: '' });

        try {
            let currentPhotoURL = photoURL;
            if (imageFile) {
                const formData = new FormData();
                formData.append('file', imageFile);
                formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

                const response = await fetch(
                    `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
                    { method: 'POST', body: formData }
                );
                const data = await response.json();

                if (data.secure_url) {
                    currentPhotoURL = data.secure_url;
                    setPhotoURL(currentPhotoURL);
                }
            }

            await updateUserProfile({
                displayName,
                photoURL: currentPhotoURL,
            });

            await axiosSecure.put('/users/profile', {
                email: user.email,
                displayName,
                photoURL: currentPhotoURL,
                phone,
                address,
                city,
                district,
                updatedAt: new Date().toISOString(),
            });

            setServerProfile((prev) => ({
                ...prev,
                phone,
                address,
                city,
                district,
            }));

            setImageFile(null);
            setSaveMessage({ type: 'success', text: 'Profile updated successfully.' });
            setIsEditing(false);
        } catch (err) {
            console.error('Failed to update profile:', err);
            setSaveMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
        } finally {
            setIsSaving(false);
        }
    };

    const inputClass =
        'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors';

    if (authLoading || isProfileLoading) {
        return <MyProfileLoader />;
    }

    const memberSince = user?.metadata?.creationTime
        ? new Date(user.metadata.creationTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        : 'N/A';

    return (
        <div className="space-y-5">
            {/* Feedback Banner */}
            {saveMessage.text && (
                <div className={`px-4 py-3 rounded-xl flex items-center justify-between gap-3 border text-sm font-medium ${
                    saveMessage.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                    <span>{saveMessage.text}</span>
                    <button type="button" onClick={() => setSaveMessage({ type: '', text: '' })} className="opacity-60 hover:opacity-100 cursor-pointer">
                        ✕
                    </button>
                </div>
            )}

            {/* Identity Banner Card */}
            <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                <div className="h-20 bg-[#03373D]" />
                <div className="px-6 pb-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10">
                        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                            <div className="relative w-20 h-20 rounded-2xl border-4 border-white bg-[#03373D] text-white flex items-center justify-center text-2xl font-semibold overflow-hidden shadow-sm shrink-0">
                                {photoPreview ? (
                                    <img
                                        src={photoPreview}
                                        alt="Avatar"
                                        className="w-full h-full object-cover"
                                        onError={() => setPhotoPreview('')}
                                    />
                                ) : (
                                    displayName?.charAt(0)?.toUpperCase() || 'U'
                                )}
                                {isEditing && (
                                    <label
                                        htmlFor="avatarUpload"
                                        title="Change photo"
                                        className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-[11px] font-medium opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                                    >
                                        Change
                                        <input
                                            id="avatarUpload"
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    setImageFile(file);
                                                    setPhotoPreview(URL.createObjectURL(file));
                                                }
                                            }}
                                        />
                                    </label>
                                )}
                            </div>

                            <div className="pt-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-semibold text-gray-900">{user?.displayName || 'User'}</h1>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                        Verified
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {user?.email} <span className="text-gray-300 mx-1">·</span> Member since {memberSince}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            {!isEditing ? (
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="px-4 py-2 rounded-xl bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] transition-colors cursor-pointer"
                                >
                                    Edit Profile
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="px-4 py-2 rounded-xl bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] disabled:opacity-60 cursor-pointer"
                                    >
                                        {isSaving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {isEditing && (
                        <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-3">
                            <label
                                htmlFor="avatarUploadBtn"
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-700 cursor-pointer"
                            >
                                Upload New Photo
                                <input
                                    id="avatarUploadBtn"
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            setImageFile(file);
                                            setPhotoPreview(URL.createObjectURL(file));
                                        }
                                    }}
                                />
                            </label>
                            {imageFile && (
                                <span className="text-xs text-emerald-700 truncate max-w-xs">{imageFile.name}</span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Unified Details Card */}
            <div className="rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100">
                {/* Account & Contact */}
                <div className="p-6 space-y-4">
                    <div>
                        <h2 className="text-sm font-semibold text-gray-900">Account &amp; Contact</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Basic identity and contact phone</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Full Name</label>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    placeholder="Enter your full name"
                                    className={inputClass}
                                />
                            ) : (
                                <p className="text-sm font-medium text-gray-900">{user?.displayName || 'Not set'}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Email</label>
                            <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Phone Number</label>
                            {isEditing ? (
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="e.g. 01712345678"
                                    className={`${inputClass} tabular-nums`}
                                />
                            ) : (
                                <p className="text-sm font-medium text-gray-900 tabular-nums">{phone || 'Not set'}</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Delivery Address */}
                <div className="p-6 space-y-4">
                    <div>
                        <h2 className="text-sm font-semibold text-gray-900">Delivery Address</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Default pickup and delivery location</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">District</label>
                            {isEditing ? (
                                <select
                                    value={district}
                                    onChange={(e) => setDistrict(e.target.value)}
                                    className={`${inputClass} cursor-pointer`}
                                >
                                    <option value="">Select your district</option>
                                    {DISTRICTS.map((d) => (
                                        <option key={d} value={d}>{d}</option>
                                    ))}
                                </select>
                            ) : (
                                <p className="text-sm font-medium text-gray-900">{district || 'Not set'}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">City / Area</label>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="Enter your city or area"
                                    className={inputClass}
                                />
                            ) : (
                                <p className="text-sm font-medium text-gray-900">{city || 'Not set'}</p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Full Address</label>
                            {isEditing ? (
                                <textarea
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="House, road, area"
                                    rows={2}
                                    className={`${inputClass} resize-none`}
                                />
                            ) : (
                                <p className="text-sm font-medium text-gray-900">{address || 'Not set'}</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyProfile;
