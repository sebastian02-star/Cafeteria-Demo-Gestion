package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.CategoriaDao.CategoriaRow;

public record CategoriaResponse(Integer id, String nombre) {
    public static CategoriaResponse from(CategoriaRow row) {
        return new CategoriaResponse(row.id(), row.nombre());
    }
}