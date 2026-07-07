import { Tabs } from 'expo-router';
import TabBarPersonnalisee from '../../components/TabBarPersonnalisee';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={props => <TabBarPersonnalisee {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index"   options={{ title: 'Accueil' }} />
      <Tabs.Screen name="comptes" options={{ title: 'Comptes' }} />
      <Tabs.Screen name="epargne" options={{ title: 'Épargne' }} />
      <Tabs.Screen name="credits" options={{ title: 'Crédits' }} />
      <Tabs.Screen name="profil"  options={{ title: 'Profil' }} />
    </Tabs>
  );
}
