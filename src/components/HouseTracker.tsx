import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, Timestamp, deleteDoc, doc, updateDoc, getDocFromServer } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Plus, Trash2, ExternalLink, Bed, Bath, Image as ImageIcon, X, Home, Upload, Building2, Filter, MapPin, DollarSign, Armchair, Pencil, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useDropzone } from 'react-dropzone';
import ReunionMap from './ReunionMap';

interface House {
  id: string;
  name: string;
  url: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  location: string;
  isFurnished: boolean;
  notes: string;
  photos: string[];
  userId: string;
  createdAt: any;
}

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
        const MAX_HEIGHT = 450;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

interface HouseCardProps {
  house: House;
  onEdit: (h: House) => void;
  onDelete: (id: string | null) => void;
  key?: React.Key;
}

function HouseCard({ house, onEdit, onDelete }: HouseCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  const nextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIndex((prev) => (prev + 1) % house.photos.length);
  };

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIndex((prev) => (prev - 1 + house.photos.length) % house.photos.length);
  };

  return (
    <motion.div
      layout
      className="group bg-white rounded-[40px] overflow-hidden border border-[#1a1a1a]/5 hover:border-[#5A5A40]/20 transition-all hover:shadow-2xl flex flex-col"
    >
      <div className="relative h-64 overflow-hidden bg-[#f5f5f0]">
        <AnimatePresence mode="wait">
          {house.photos.length > 0 ? (
            <motion.img
              key={currentPhotoIndex}
              src={house.photos[currentPhotoIndex]}
              alt={house.name}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x > 50) prevPhoto({ stopPropagation: () => {} } as any);
                else if (info.offset.x < -50) nextPhoto({ stopPropagation: () => {} } as any);
              }}
              className="absolute inset-0 w-full h-full object-cover cursor-grab active:cursor-grabbing"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="w-12 h-12 text-[#5A5A40]/10" />
            </div>
          )}
        </AnimatePresence>

        {house.photos.length > 1 && (
          <>
            <button
              onClick={prevPhoto}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur-md rounded-full text-[#5A5A40] md:opacity-0 md:group-hover:opacity-100 transition-all shadow-sm hover:bg-white opacity-100"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextPhoto}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur-md rounded-full text-[#5A5A40] md:opacity-0 md:group-hover:opacity-100 transition-all shadow-sm hover:bg-white opacity-100"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-6 right-6 bg-[#1a1a1a]/80 backdrop-blur-md text-white px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest">
              {currentPhotoIndex + 1} / {house.photos.length}
            </div>
          </>
        )}
        
        <div className="absolute top-6 left-6 flex flex-wrap gap-2">
          <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm">
            {house.bedrooms} {house.bedrooms === 1 ? 'Bed' : 'Beds'}
          </div>
          <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm">
            {house.bathrooms} {house.bathrooms === 1 ? 'Bath' : 'Baths'}
          </div>
          {house.isFurnished && (
            <div className="bg-[#5A5A40] text-white px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1">
              <Armchair className="w-3 h-3" /> Furnished
            </div>
          )}
        </div>

        <div className="absolute bottom-6 left-6">
          <div className="bg-white/90 backdrop-blur-md px-6 py-3 rounded-2xl text-lg font-serif font-light shadow-sm">
            ${house.price?.toLocaleString()}<span className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 ml-1">/mo</span>
          </div>
        </div>

        <div className="absolute top-6 right-6 flex gap-2">
          <button
            onClick={() => onEdit(house)}
            className="p-3 bg-white/90 backdrop-blur-md text-[#5A5A40] hover:text-[#1a1a1a] rounded-full md:opacity-0 md:group-hover:opacity-100 transition-all shadow-sm md:translate-y-2 md:group-hover:translate-y-0 opacity-100 translate-y-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(house.id)}
            className="p-3 bg-white/90 backdrop-blur-md text-[#5A5A40] hover:text-red-500 rounded-full md:opacity-0 md:group-hover:opacity-100 transition-all shadow-sm md:translate-y-2 md:group-hover:translate-y-0 opacity-100 translate-y-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-8 space-y-6 flex-1">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-2xl font-serif font-light leading-tight">{house.name}</h3>
          </div>
          {house.location && (
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">
              <MapPin className="w-3 h-3" /> {house.location}
            </div>
          )}
          {house.url && (
            <a 
              href={house.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-[#5A5A40] hover:text-[#1a1a1a] transition-colors"
            >
              Listing <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {house.notes && (
          <p className="text-[#5A5A40] text-sm leading-relaxed italic opacity-70">
            "{house.notes}"
          </p>
        )}

        {house.photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {house.photos.map((url, i) => (
              <button
                key={i}
                onClick={() => setCurrentPhotoIndex(i)}
                className={cn(
                  "w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border transition-all",
                  currentPhotoIndex === i ? "border-[#5A5A40] ring-2 ring-[#5A5A40]/20" : "border-[#1a1a1a]/5 opacity-50 hover:opacity-100"
                )}
              >
                <img 
                  src={url} 
                  alt="" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, auth: any) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map((provider: any) => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  let userMessage = "An error occurred with the database.";
  const lowerError = errInfo.error.toLowerCase();
  
  if (lowerError.includes("insufficient permissions") || lowerError.includes("permission-denied")) {
    userMessage = "You don't have permission to perform this action.";
  } else if (lowerError.includes("too large") || lowerError.includes("size") || lowerError.includes("1mib") || lowerError.includes("limit")) {
    userMessage = "The property details (likely photos) are too large for the database. Please try with fewer photos (max 8 recommended).";
  } else if (lowerError.includes("quota exceeded") || lowerError.includes("resource-exhausted")) {
    userMessage = "Database quota exceeded. Please try again later.";
  }
  
  return userMessage;
}

export default function HouseTracker({ user, sharedHouses }: { user: User, sharedHouses: House[] }) {
  const houses = sharedHouses;
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConnectionOk, setIsConnectionOk] = useState(true);
  const [filters, setFilters] = useState({
    minBedrooms: 0,
    minBathrooms: 0,
    minPrice: 0,
    maxPrice: 2000,
    location: '',
    furnishedStatus: 'all' // 'all', 'furnished', 'unfurnished'
  });
  const [newHouse, setNewHouse] = useState({
    name: '',
    url: '',
    bedrooms: 1,
    bathrooms: 1,
    price: '',
    location: '',
    isFurnished: false,
    notes: '',
    photos: [] as string[]
  });
  const [photoInput, setPhotoInput] = useState('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const remainingSlots = 8 - newHouse.photos.length;
    
    if (remainingSlots <= 0) {
      setErrorMessage("Maximum 8 photos reached. Please remove some photos before adding more.");
      return;
    }

    let filesToProcess = acceptedFiles;
    let limitReached = false;

    if (acceptedFiles.length > remainingSlots) {
      filesToProcess = acceptedFiles.slice(0, remainingSlots);
      limitReached = true;
    }

    setIsUploading(true);
    setErrorMessage(null);
    
    try {
      const compressedImages = await Promise.all(filesToProcess.map(compressImage));
      setNewHouse(prev => ({ ...prev, photos: [...prev.photos, ...compressedImages] }));
      
      if (limitReached) {
        setErrorMessage(`Only the first ${remainingSlots} photos were added due to the 8-photo limit.`);
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      setErrorMessage("Failed to process images. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }, [newHouse.photos.length]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    accept: { 'image/*': [] },
    multiple: true 
  } as any);

  useEffect(() => {
    // Connection test
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'houses', 'connection-test'));
      } catch (error: any) {
        if (error.message?.includes('the client is offline')) {
          setIsConnectionOk(false);
        }
      }
    };
    testConnection();
  }, []);

  const handleAddHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHouse.name) return;
    setErrorMessage(null);

    try {
      const parsedPrice = parseFloat(newHouse.price.toString());
      const houseData = {
        ...newHouse,
        price: isNaN(parsedPrice) ? 0 : parsedPrice,
        userId: user.uid,
        updatedAt: Timestamp.now()
      };

      const path = 'houses';
      if (editingId) {
        try {
          await updateDoc(doc(db, path, editingId), houseData);
        } catch (err) {
          const msg = handleFirestoreError(err, OperationType.WRITE, `${path}/${editingId}`, { currentUser: user });
          setErrorMessage(msg);
          return;
        }
      } else {
        try {
          await addDoc(collection(db, path), {
            ...houseData,
            createdAt: Timestamp.now()
          });
        } catch (err) {
          const msg = handleFirestoreError(err, OperationType.CREATE, path, { currentUser: user });
          setErrorMessage(msg);
          return;
        }
      }
      
      setNewHouse({ name: '', url: '', bedrooms: 1, bathrooms: 1, price: '', location: '', isFurnished: false, notes: '', photos: [] });
      setIsAdding(false);
      setEditingId(null);
    } catch (error) {
      console.error("Error saving house:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
    }
  };

  const handleEdit = (house: House) => {
    setNewHouse({
      name: house.name,
      url: house.url || '',
      bedrooms: house.bedrooms,
      bathrooms: house.bathrooms,
      price: house.price.toString(),
      location: house.location || '',
      isFurnished: house.isFurnished || false,
      notes: house.notes || '',
      photos: house.photos || []
    });
    setEditingId(house.id);
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addPhoto = () => {
    if (photoInput && !newHouse.photos.includes(photoInput)) {
      setNewHouse(prev => ({ ...prev, photos: [...prev.photos, photoInput] }));
      setPhotoInput('');
    }
  };

  const removePhoto = (index: number) => {
    setNewHouse(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  const deleteHouse = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'houses', id));
      setDeleteConfirmId(null);
    } catch (error) {
      console.error("Error deleting house:", error);
      setErrorMessage("Failed to delete property.");
    }
  };

  const filteredHouses = houses.filter(house => {
    if (filters.minBedrooms && house.bedrooms < filters.minBedrooms) return false;
    if (filters.minBathrooms && house.bathrooms < filters.minBathrooms) return false;
    if (house.price < filters.minPrice) return false;
    if (house.price > filters.maxPrice) return false;
    if (filters.location && house.location !== filters.location) return false;
    if (filters.furnishedStatus === 'furnished' && !house.isFurnished) return false;
    if (filters.furnishedStatus === 'unfurnished' && house.isFurnished) return false;
    return true;
  });

  const uniqueLocations = Array.from(new Set(houses.map(h => h.location).filter(Boolean))).sort();
  const maxPriceLimit = Math.max(...houses.map(h => h.price || 0), 2000);
  const maxBedroomsInData = Math.max(...houses.map(h => h.bedrooms || 0), 5);
  const maxBathroomsInData = Math.max(...houses.map(h => h.bathrooms || 0), 5);

  const activeFilterCount = [
    filters.minBedrooms > 0,
    filters.minBathrooms > 0,
    filters.minPrice > 0,
    filters.maxPrice < maxPriceLimit,
    filters.location !== '',
    filters.furnishedStatus !== 'all'
  ].filter(Boolean).length;

  return (
    <div className="space-y-12">
      {!isConnectionOk && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5" />
          You appear to be offline. Changes may not be saved until you reconnect.
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between gap-3 text-red-800 text-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {errorMessage}
          </div>
          <button onClick={() => setErrorMessage(null)}><X className="w-4 h-4" /></button>
        </div>
      )}
      <ReunionMap 
        houses={houses} 
        onCityClick={(city) => setFilters(prev => ({ ...prev, location: city }))}
        selectedCity={filters.location}
      />
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-4xl font-serif font-light tracking-tight">Rental Offers</h2>
          <p className="text-[#5A5A40]/60 font-serif italic text-sm">Track and compare your potential new homes.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-full transition-all text-[10px] font-bold uppercase tracking-[0.2em] border",
              activeFilterCount > 0 
                ? "bg-[#5A5A40] text-white border-[#5A5A40]" 
                : "bg-white text-[#5A5A40] border-[#1a1a1a]/10 hover:border-[#5A5A40]"
            )}
          >
            <Filter className="w-4 h-4" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
            <button
              onClick={() => {
                if (isAdding) {
                  setIsAdding(false);
                  setEditingId(null);
                  setNewHouse({ name: '', url: '', bedrooms: 1, bathrooms: 1, price: '', location: '', isFurnished: false, notes: '', photos: [] });
                } else {
                  setIsAdding(true);
                }
              }}
              className="flex items-center gap-3 bg-[#1a1a1a] text-white px-8 py-4 rounded-full hover:bg-[#333] transition-all shadow-xl text-[10px] font-bold uppercase tracking-[0.2em]"
            >
              {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {isAdding ? 'Cancel' : 'New House'}
            </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white p-8 rounded-[32px] border border-[#1a1a1a]/5 shadow-lg mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] uppercase tracking-widest font-black text-[#5A5A40]/60">Min Bedrooms: {filters.minBedrooms}</label>
                </div>
                <input
                  type="range"
                  min="0"
                  max={maxBedroomsInData}
                  step="1"
                  value={filters.minBedrooms}
                  onChange={e => setFilters({ ...filters, minBedrooms: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-[#f5f5f0] rounded-lg appearance-none cursor-pointer accent-[#5A5A40]"
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] uppercase tracking-widest font-black text-[#5A5A40]/60">Min Bathrooms: {filters.minBathrooms}</label>
                </div>
                <input
                  type="range"
                  min="0"
                  max={maxBathroomsInData}
                  step="1"
                  value={filters.minBathrooms}
                  onChange={e => setFilters({ ...filters, minBathrooms: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-[#f5f5f0] rounded-lg appearance-none cursor-pointer accent-[#5A5A40]"
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] uppercase tracking-widest font-black text-[#5A5A40]/60">
                    Price Range: ${filters.minPrice} - ${filters.maxPrice}
                  </label>
                </div>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <span className="text-[8px] uppercase tracking-widest text-[#5A5A40]/40">Min Price</span>
                    <input
                      type="range"
                      min="0"
                      max={maxPriceLimit}
                      step="50"
                      value={filters.minPrice}
                      onChange={e => setFilters({ ...filters, minPrice: Math.min(parseInt(e.target.value), filters.maxPrice) })}
                      className="w-full h-1.5 bg-[#f5f5f0] rounded-lg appearance-none cursor-pointer accent-[#5A5A40]"
                    />
                  </div>
                  <div className="space-y-2">
                    <span className="text-[8px] uppercase tracking-widest text-[#5A5A40]/40">Max Price</span>
                    <input
                      type="range"
                      min="0"
                      max={maxPriceLimit}
                      step="50"
                      value={filters.maxPrice}
                      onChange={e => setFilters({ ...filters, maxPrice: Math.max(parseInt(e.target.value), filters.minPrice) })}
                      className="w-full h-1.5 bg-[#f5f5f0] rounded-lg appearance-none cursor-pointer accent-[#5A5A40]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] uppercase tracking-widest font-black text-[#5A5A40]/60">Location</label>
                <select
                  value={filters.location}
                  onChange={e => setFilters({ ...filters, location: e.target.value })}
                  className="w-full bg-[#f5f5f0] border-none rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-[#5A5A40] transition-all"
                >
                  <option value="">All Locations</option>
                  {uniqueLocations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] uppercase tracking-widest font-black text-[#5A5A40]/60">Furnished Status</label>
                <select
                  value={filters.furnishedStatus}
                  onChange={e => setFilters({ ...filters, furnishedStatus: e.target.value })}
                  className="w-full bg-[#f5f5f0] border-none rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-[#5A5A40] transition-all"
                >
                  <option value="all">All Properties</option>
                  <option value="furnished">Furnished Only</option>
                  <option value="unfurnished">Unfurnished Only</option>
                </select>
              </div>

              <div className="flex items-end justify-end">
                <button
                  onClick={() => setFilters({ minBedrooms: 0, minBathrooms: 0, minPrice: 0, maxPrice: maxPriceLimit, location: '', furnishedStatus: 'all' })}
                  className="text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors pb-3"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-10 rounded-[40px] border border-[#1a1a1a]/5 shadow-2xl space-y-10"
          >
            <div className="flex items-center gap-3 text-[#5A5A40] uppercase tracking-[0.2em] text-[10px] font-bold">
              <span className="w-8 h-[1px] bg-[#5A5A40]"></span>
              {editingId ? 'Edit Property' : 'Property Details'}
            </div>

            <form onSubmit={handleAddHouse} className="space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Property Name</label>
                  <input
                    type="text"
                    required
                    value={newHouse.name}
                    onChange={e => setNewHouse({ ...newHouse, name: e.target.value })}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm placeholder:text-[#5A5A40]/30"
                    placeholder="e.g. Soho Loft"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Location / Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                    <input
                      type="text"
                      value={newHouse.location}
                      onChange={e => setNewHouse({ ...newHouse, location: e.target.value })}
                      className="w-full bg-[#f5f5f0] border-none rounded-2xl pl-14 pr-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm placeholder:text-[#5A5A40]/30"
                      placeholder="e.g. Greenwich Village, NY"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Monthly Rent</label>
                  <div className="relative">
                    <DollarSign className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                    <input
                      type="number"
                      value={newHouse.price}
                      onChange={e => setNewHouse({ ...newHouse, price: e.target.value })}
                      className="w-full bg-[#f5f5f0] border-none rounded-2xl pl-14 pr-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm font-mono"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Listing Link</label>
                  <input
                    type="url"
                    value={newHouse.url}
                    onChange={e => setNewHouse({ ...newHouse, url: e.target.value })}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm placeholder:text-[#5A5A40]/30"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Bedrooms</label>
                  <div className="relative">
                    <Bed className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                    <input
                      type="number"
                      min="1"
                      value={newHouse.bedrooms}
                      onChange={e => setNewHouse({ ...newHouse, bedrooms: parseInt(e.target.value) })}
                      className="w-full bg-[#f5f5f0] border-none rounded-2xl pl-14 pr-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Bathrooms</label>
                  <div className="relative">
                    <Bath className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                    <input
                      type="number"
                      min="1"
                      value={newHouse.bathrooms}
                      onChange={e => setNewHouse({ ...newHouse, bathrooms: parseInt(e.target.value) })}
                      className="w-full bg-[#f5f5f0] border-none rounded-2xl pl-14 pr-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-2 flex flex-col justify-end">
                  <label className="flex items-center gap-4 cursor-pointer group bg-[#f5f5f0] p-5 rounded-2xl transition-all hover:bg-[#5A5A40]/5">
                    <div className={cn(
                      "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all",
                      newHouse.isFurnished ? "bg-[#5A5A40] border-[#5A5A40]" : "border-[#5A5A40]/20"
                    )}>
                      {newHouse.isFurnished && <Armchair className="w-4 h-4 text-white" />}
                    </div>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={newHouse.isFurnished}
                      onChange={e => setNewHouse({ ...newHouse, isFurnished: e.target.checked })}
                    />
                    <span className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Furnished Property</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Notes</label>
                  <textarea
                    value={newHouse.notes}
                    onChange={e => setNewHouse({ ...newHouse, notes: e.target.value })}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm placeholder:text-[#5A5A40]/30 min-h-[120px]"
                    placeholder="Brief notes about the property, viewing times, etc..."
                  />
                </div>
                <div className="space-y-6">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Media Assets</label>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div 
                    {...getRootProps()} 
                    className={cn(
                      "border-2 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4",
                      isDragActive ? "border-[#5A5A40] bg-[#5A5A40]/5" : "border-[#1a1a1a]/10 hover:border-[#5A5A40]/40"
                    )}
                  >
                    <input {...getInputProps()} />
                    <Upload className="w-8 h-8 text-[#5A5A40]/40" />
                    <div className="space-y-1">
                      <span className="block text-[10px] font-black uppercase tracking-widest text-[#5A5A40]">
                        {isUploading ? 'Processing...' : 'Upload Local Files'}
                      </span>
                      <span className="block text-[8px] text-[#5A5A40]/40 uppercase tracking-widest">Drag & drop or click</span>
                    </div>
                  </div>

                  <div className="space-y-4 flex flex-col justify-center">
                    <div className="flex gap-3">
                      <input
                        type="url"
                        value={photoInput}
                        onChange={e => setPhotoInput(e.target.value)}
                        className="flex-1 bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-xs"
                        placeholder="Or paste image URL..."
                      />
                      <button
                        type="button"
                        onClick={addPhoto}
                        className="bg-[#1a1a1a] text-white px-6 rounded-2xl hover:bg-[#333] transition-all text-xs font-bold uppercase tracking-widest"
                      >
                        Add
                      </button>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 pt-2">
                      {newHouse.photos.map((url, i) => (
                        <div key={i} className="relative group w-20 h-20 rounded-2xl overflow-hidden border border-[#1a1a1a]/10">
                          <img src={url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-5 h-5 text-white" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingId(null);
                    setNewHouse({ name: '', url: '', bedrooms: 1, bathrooms: 1, price: '', location: '', isFurnished: false, notes: '', photos: [] });
                  }}
                  className="px-10 py-5 rounded-2xl text-[#5A5A40] font-bold uppercase tracking-widest text-[10px] hover:bg-[#f5f5f0] transition-all"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={!newHouse.name}
                  className="bg-[#1a1a1a] text-white px-12 py-5 rounded-2xl hover:bg-[#333] transition-all shadow-2xl disabled:opacity-50 text-[10px] font-black uppercase tracking-[0.2em]"
                >
                  {editingId ? 'Update Property' : 'Save Property'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {filteredHouses.map(house => (
          <HouseCard 
            key={house.id} 
            house={house} 
            onEdit={handleEdit} 
            onDelete={(id) => setDeleteConfirmId(id)} 
          />
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirmId(null)}
              className="absolute inset-0 bg-[#1a1a1a]/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white p-8 rounded-[32px] shadow-2xl max-w-sm w-full text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500">
                <Trash2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-light">Delete Property?</h3>
                <p className="text-[#5A5A40]/60 text-sm italic">This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 px-6 py-4 rounded-2xl text-[#5A5A40] font-bold uppercase tracking-widest text-[10px] hover:bg-[#f5f5f0] transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteHouse(deleteConfirmId)}
                  className="flex-1 bg-red-500 text-white px-6 py-4 rounded-2xl hover:bg-red-600 transition-all text-[10px] font-bold uppercase tracking-widest"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {filteredHouses.length === 0 && !isAdding && (
        <div className="text-center py-32 bg-white rounded-[40px] border border-dashed border-[#1a1a1a]/10">
          <div className="w-20 h-20 bg-[#f5f5f0] rounded-full flex items-center justify-center mx-auto mb-6">
            <Building2 className="w-8 h-8 text-[#5A5A40]/20" />
          </div>
          <h3 className="text-2xl font-serif font-light mb-2">
            {activeFilterCount > 0 ? 'No matches found' : 'No offers tracked'}
          </h3>
          <p className="text-[#5A5A40]/60 font-serif italic text-sm">
            {activeFilterCount > 0 ? 'Try adjusting your filters.' : 'Start building your shortlist.'}
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={() => setFilters({ minBedrooms: 0, minBathrooms: 0, minPrice: 0, maxPrice: maxPriceLimit, location: '', furnishedStatus: 'all' })}
              className="mt-6 text-[10px] font-black uppercase tracking-widest text-[#5A5A40] hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
