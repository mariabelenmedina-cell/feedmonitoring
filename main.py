import pandas as pd
import os

# Ruta de la carpeta data
data_path = "data"

# Lista para guardar los archivos
dataframes = []

# Recorrer todos los archivos en la carpeta
for file in os.listdir(data_path):
    if file.endswith(".csv"):
        file_path = os.path.join(data_path, file)
        df = pd.read_csv(file_path)
        dataframes.append(df)

# Unir todos los CSV en uno solo
combined_df = pd.concat(dataframes, ignore_index=True)

# Mostrar primeras filas
print(combined_df.head())
print("\nColumnas:")
print(combined_df.columns)

print("\nInfo general:")
print(combined_df.info())

print("\nValores nulos por columna:")
print(combined_df.isnull().sum())
combined_df = combined_df.dropna(axis=1, how='all')
print(combined_df.head(10))
combined_df.to_json("data.json", orient="records")

