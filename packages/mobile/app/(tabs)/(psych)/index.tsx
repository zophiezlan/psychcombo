import { cachedPsychs, cachedRisks } from "@/lib/fetchData";
import { linkify } from "shared";
import { Link } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ScreenOrientation from 'expo-screen-orientation';


const preprocess = (data: any, data2: any) => {
  const psychoactives = data;
  let idx = {} as any;
  for (let sub of psychoactives) {
    idx[sub["slug"]] = sub;
  }
  let substances = [];
  for (let drug of data2["drugs"]) {
    let item = idx[linkify(drug)];
    if (item !== undefined) {
      substances.push(item);
    }
  }
  return substances;
};

const App = () => {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [numColumns, setNumColumns] = useState(3);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    const fetchAndSetData = async () => {
      try {
        const [psychs, risks] = await Promise.all([cachedPsychs(), cachedRisks()]);
        const substances = preprocess(psychs, risks);
        setData(substances);
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setIsLoading(false);
        setError(error);
      }
    };

    fetchAndSetData();
  }, []);

  useEffect(() => {
    const updateColumns = async () => {
      const orientation = await ScreenOrientation.getOrientationAsync();
      if (
        orientation === ScreenOrientation.Orientation.PORTRAIT_UP ||
        orientation === ScreenOrientation.Orientation.PORTRAIT_DOWN
      ) {
        setNumColumns(3);
      } else {
        setNumColumns(6);
      }
    };

    updateColumns();
    const subscription = ScreenOrientation.addOrientationChangeListener(updateColumns);
    return () => {
      subscription.remove();
    };
  }, []);

  if (isLoading) {
    return (
      <View>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View>
        <Text>Error!: {error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      className="flex flex-wrap justify-center flex-row"
      edges={Platform.OS === "android" ? ["top"] : []}
    >
      <FlatList
        key={`flatlist-${numColumns}`}
        data={data}
        renderItem={({ item }) => (
          <Link
            href={{
              pathname: "/details/[slug]",
              params: { slug: item.slug },
            }}
          >
            <View className={`p-2 w-36 min-h-12 m-1 rounded-lg p-1 border-solid border-2 border-slate-200`}>
              <Text className="bg-opacity-1"> {item.data.title}</Text>
            </View>
          </Link>
        )}
        numColumns={numColumns}
        keyExtractor={(item) => item.slug}
      />
    </SafeAreaView>
  );
};

export default App;
