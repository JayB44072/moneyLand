import { Redirect } from 'expo-router';

// Ce fichier redirige vers l'auth guard dans _layout.tsx
// La redirection réelle est gérée par GardeAuth dans _layout.tsx
export default function Index() {
  return <Redirect href="/(auth)/connexion" />;
}
