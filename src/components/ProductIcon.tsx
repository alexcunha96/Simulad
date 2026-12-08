import {
  Armchair,
  Backpack,
  Bike,
  Bot,
  Camera,
  Car,
  Coffee,
  Droplet,
  Footprints,
  Gamepad2,
  Gauge,
  Glasses,
  Headphones,
  Keyboard,
  Lamp,
  Laptop,
  Navigation,
  Shirt,
  ShoppingBag,
  Smartphone,
  Trophy,
  Tv,
  Watch,
  Zap,
} from 'lucide-react';
import { ProductDef } from '../types/game';

interface ProductIconProps {
  iconKey: ProductDef['iconKey'];
  className?: string;
}

export function ProductIcon({ iconKey, className = 'w-5 h-5' }: ProductIconProps) {
  switch (iconKey) {
    case 'headphones':
      return <Headphones className={className} />;
    case 'watch':
      return <Watch className={className} />;
    case 'keyboard':
      return <Keyboard className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'sneakers':
      return <Footprints className={className} />;
    case 'backpack':
      return <Backpack className={className} />;
    case 'sunglasses':
      return <Glasses className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'lamp':
      return <Lamp className={className} />;
    case 'chair':
      return <Armchair className={className} />;
    case 'bottle':
      return <Droplet className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'motorcycle':
      return <Gauge className={className} />;
    case 'scooter':
      return <Zap className={className} />;
    case 'phone':
      return <Smartphone className={className} />;
    case 'console':
      return <Gamepad2 className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'drone':
      return <Navigation className={className} />;
    case 'jacket':
      return <Shirt className={className} />;
    case 'bag':
      return <ShoppingBag className={className} />;
    case 'vacuum':
      return <Bot className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'racket':
      return <Trophy className={className} />;
  }
}
