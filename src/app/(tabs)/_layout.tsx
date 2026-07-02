import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../../constants/couleurs';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface TabConfig {
  name: string;
  title: string;
  iconeActif: IoniconName;
  iconeInactif: IoniconName;
}

const TABS: TabConfig[] = [
  { name: 'index', title: 'Accueil', iconeActif: 'home', iconeInactif: 'home-outline' },
  { name: 'comptes', title: 'Comptes', iconeActif: 'card', iconeInactif: 'card-outline' },
  { name: 'epargne', title: 'Épargne', iconeActif: 'trending-up', iconeInactif: 'trending-up-outline' },
  { name: 'credits', title: 'Crédits', iconeActif: 'cash', iconeInactif: 'cash-outline' },
  { name: 'profil', title: 'Profil', iconeActif: 'person', iconeInactif: 'person-outline' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Couleurs.primaire,
        tabBarInactiveTintColor: Couleurs.texteSecondaire,
        tabBarStyle: {
          backgroundColor: Couleurs.blanc,
          borderTopColor: '#E8E8E8',
          borderTopWidth: 1,
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      {TABS.map(tab => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? tab.iconeActif : tab.iconeInactif}
                size={size}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
