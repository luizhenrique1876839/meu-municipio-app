import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, SafeAreaView, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from "react-native";
import * as Location from "expo-location";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { apiRequest } from "./src/services/api";

const Stack = createNativeStackNavigator();
const IBGE_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/estados/PE/municipios";

function Botao({ titulo, onPress, secundario = false, disabled = false }) {
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.button, secundario && styles.buttonSecondary, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, secundario && styles.buttonSecondaryText]}>{titulo}</Text>
    </TouchableOpacity>
  );
}

function HomeScreen({ navigation }) {
  const [municipios, setMunicipios] = useState([]);
  const [filtro, setFiltro] = useState("");
  const [selecionado, setSelecionado] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    fetch(IBGE_URL)
      .then(r => { if (!r.ok) throw new Error("Falha ao consultar o IBGE"); return r.json(); })
      .then(setMunicipios)
      .catch(() => Alert.alert("Erro", "Não foi possível carregar os municípios do IBGE. Verifique sua internet."))
      .finally(() => setCarregando(false));
  }, []);

  const lista = municipios.filter(m => m.nome.toLowerCase().includes(filtro.toLowerCase()));
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>DADOS OFICIAIS • IBGE</Text>
        <Text style={styles.heading}>Meu Município</Text>
        <Text style={styles.paragraph}>Consulte os municípios de Pernambuco e registre sua localização.</Text>
        <TextInput style={styles.input} placeholder="Buscar município..." value={filtro} onChangeText={setFiltro} />
        {selecionado ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>MUNICÍPIO SELECIONADO</Text>
            <Text style={styles.cardTitle}>{selecionado.nome}</Text>
            <Text style={styles.paragraph}>Pernambuco • Código IBGE: {selecionado.id}</Text>
            <Botao titulo="Ver detalhes e registrar GPS" onPress={() => navigation.navigate("Localização", { municipio: selecionado })} />
            <Botao titulo="Escolher outro" secundario onPress={() => setSelecionado(null)} />
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Municípios de Pernambuco</Text>
            {carregando ? <ActivityIndicator size="large" color="#176B55" /> : (
              <FlatList
                data={lista}
                keyExtractor={item => String(item.id)}
                scrollEnabled={false}
                initialNumToRender={15}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.listItem} onPress={() => setSelecionado(item)}>
                    <Text style={styles.listText}>{item.nome}</Text><Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.paragraph}>Nenhum município encontrado.</Text>}
              />
            )}
          </View>
        )}
        <Botao titulo="Ver histórico de localizações" secundario onPress={() => navigation.navigate("Histórico")} />
      </ScrollView>
    </SafeAreaView>
  );
}

function LocationScreen({ route, navigation }) {
  const { municipio } = route.params;
  const [coords, setCoords] = useState(null);
  const [endereco, setEndereco] = useState("");
  const [busy, setBusy] = useState(false);

  async function obterGPS() {
    try {
      setBusy(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permissão necessária", "Autorize o acesso à localização para continuar.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords(position.coords);
      const places = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
      if (places[0]) {
        const p = places[0];
        setEndereco([p.street, p.district, p.city, p.region].filter(Boolean).join(", "));
      }
    } catch (error) {
      Alert.alert("Erro no GPS", error.message || "Não foi possível obter a localização.");
    } finally {
      setBusy(false);
    }
  }

  async function salvar() {
    if (!coords) return Alert.alert("Atenção", "Primeiro obtenha sua localização pelo GPS.");
    try {
      setBusy(true);
      await apiRequest("/localizacoes", {
        method: "POST",
        body: JSON.stringify({
          latitude: coords.latitude,
          longitude: coords.longitude,
          municipio: municipio.nome,
          estado: "PE",
          codigo_ibge: String(municipio.id),
          endereco
        })
      });
      Alert.alert("Sucesso", "Localização salva no banco de dados!", [
        { text: "Ver histórico", onPress: () => navigation.navigate("Histórico") },
        { text: "OK", style: "cancel" }
      ]);
    } catch (error) {
      Alert.alert("Erro ao salvar", error.message + "\n\nConfira o endereço do backend em src/services/api.js e se o servidor está ligado.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>LOCALIZAÇÃO DO DISPOSITIVO</Text>
        <Text style={styles.heading}>{municipio.nome}</Text>
        <Text style={styles.paragraph}>Código IBGE: {municipio.id} • Pernambuco</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Coordenadas GPS</Text>
          {coords ? (
            <>
              <Text style={styles.coordinate}>Latitude: {coords.latitude.toFixed(6)}</Text>
              <Text style={styles.coordinate}>Longitude: {coords.longitude.toFixed(6)}</Text>
              {!!endereco && <Text style={styles.paragraph}>Endereço aproximado: {endereco}</Text>}
            </>
          ) : <Text style={styles.paragraph}>Sua localização ainda não foi obtida.</Text>}
          <Botao titulo={busy ? "Aguarde..." : "Obter minha localização"} onPress={obterGPS} disabled={busy} />
          <Botao titulo={busy ? "Aguarde..." : "Salvar localização no servidor"} onPress={salvar} disabled={busy || !coords} />
        </View>
        <Botao titulo="Voltar" secundario onPress={() => navigation.goBack()} />
      </ScrollView>
    </SafeAreaView>
  );
}

function HistoryScreen() {
  const [registros, setRegistros] = useState([]);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");

  async function carregar() {
    try {
      setBusy(true); setErro("");
      setRegistros(await apiRequest("/localizacoes"));
    } catch (error) {
      setErro(error.message + " Confira se o backend está rodando e se o IP está correto em src/services/api.js.");
    } finally { setBusy(false); }
  }

  useEffect(() => { carregar(); }, []);
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>BANCO DE DADOS • SQLITE</Text>
        <Text style={styles.heading}>Histórico</Text>
        <Text style={styles.paragraph}>Registros enviados ao backend.</Text>
        <Botao titulo="Atualizar histórico" onPress={carregar} disabled={busy} />
        {busy && <ActivityIndicator size="large" color="#176B55" />}
        {!!erro && <Text style={styles.error}>{erro}</Text>}
        <FlatList
          data={registros}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item }) => (
            <View style={styles.historyCard}>
              <Text style={styles.cardTitle}>{item.municipio} - {item.estado}</Text>
              <Text style={styles.paragraph}>IBGE: {item.codigo_ibge || "Não informado"}</Text>
              <Text style={styles.coordinate}>{Number(item.latitude).toFixed(6)}, {Number(item.longitude).toFixed(6)}</Text>
              {!!item.endereco && <Text style={styles.paragraph}>{item.endereco}</Text>}
              <Text style={styles.date}>Registro: {item.criado_em}</Text>
            </View>
          )}
          ListEmptyComponent={!busy && !erro ? <Text style={styles.paragraph}>Nenhum registro salvo ainda.</Text> : null}
        />
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{
        headerStyle: { backgroundColor: "#0E3B32" },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: { fontWeight: "bold" },
        contentStyle: { backgroundColor: "#F3F6F4" }
      }}>
        <Stack.Screen name="Início" component={HomeScreen} />
        <Stack.Screen name="Localização" component={LocationScreen} />
        <Stack.Screen name="Histórico" component={HistoryScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F6F4" },
  content: { padding: 20, paddingBottom: 36 },
  eyebrow: { color: "#176B55", fontSize: 11, fontWeight: "800", letterSpacing: 1.5, marginTop: 8 },
  heading: { fontSize: 30, fontWeight: "800", color: "#123B32", marginTop: 8, marginBottom: 8 },
  paragraph: { color: "#5E6D67", fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 10 },
  input: { backgroundColor: "#FFFFFF", borderColor: "#D9E2DD", borderWidth: 1, borderRadius: 12, padding: 14, marginVertical: 14, fontSize: 15 },
  card: { backgroundColor: "#FFFFFF", padding: 18, borderRadius: 16, marginVertical: 12, borderWidth: 1, borderColor: "#E2EAE5" },
  cardLabel: { color: "#176B55", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  cardTitle: { fontSize: 19, fontWeight: "800", color: "#183D33", marginBottom: 8 },
  listItem: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: "#EDF1EE", flexDirection: "row", justifyContent: "space-between" },
  listText: { color: "#243B33", fontSize: 15 },
  chevron: { color: "#176B55", fontSize: 22, marginTop: -4 },
  button: { backgroundColor: "#176B55", padding: 15, borderRadius: 12, alignItems: "center", marginTop: 10 },
  buttonSecondary: { backgroundColor: "#E6F0EA" },
  buttonText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  buttonSecondaryText: { color: "#176B55" },
  disabled: { opacity: 0.5 },
  coordinate: { color: "#243B33", fontSize: 14, marginVertical: 4 },
  error: { color: "#B42318", marginVertical: 12, lineHeight: 20 },
  historyCard: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 14, marginTop: 12, borderWidth: 1, borderColor: "#E2EAE5" },
  date: { color: "#84918B", fontSize: 11, marginTop: 8 }
});
