// src/admin/customDataProvider.js
const apiUrl = 'https://skripsi-api-995782183824.asia-southeast2.run.app';

const customDataProvider = {
  getList: async (resource, params) => {
    const response = await fetch(`${apiUrl}/${resource}`);
    const data = await response.json();

    return {
      data: data.map((item, index) => ({
        ...item,
        id: item.id || index, // React Admin butuh field `id`
      })),
      total: data.length,
    };
  },

  getOne: async (resource, params) => {
    const response = await fetch(`${apiUrl}/${resource}/${params.id}`);
    const data = await response.json();

    return { data };
  },

  create: async (resource, params) => {
    const response = await fetch(`${apiUrl}/${resource}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params.data),
    });
    const data = await response.json();

    return { data: { ...params.data, id: data.id } };
  },

  update: async (resource, params) => {
    await fetch(`${apiUrl}/${resource}/${params.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params.data),
    });

    return { data: params.data };
  },

  delete: async (resource, params) => {
    await fetch(`${apiUrl}/${resource}/${params.id}`, {
      method: 'DELETE',
    });

    return { data: { id: params.id } };
  },

  // Optional: Implement if needed
  getMany: () => Promise.resolve({ data: [] }),
  getManyReference: () => Promise.resolve({ data: [], total: 0 }),
};

export default customDataProvider;
