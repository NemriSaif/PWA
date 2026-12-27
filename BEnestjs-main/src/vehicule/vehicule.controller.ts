import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { VehiculeService } from './vehicule.service';
import { CreateVehiculeDto } from './dto/create-vehicule.dto';
import { UpdateVehiculeDto } from './dto/update-vehicule.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../user/schemas/user.schema';

@Controller('vehicule')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MANAGER)
export class VehiculeController {
  constructor(private readonly vehiculeService: VehiculeService) {}

  @Post()
  @UsePipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }),
  )
  async create(@Body() createVehiculeDto: CreateVehiculeDto) {
    const vehicule = await this.vehiculeService.create(createVehiculeDto);
    console.log('✅ Vehicle added successfully:', vehicule);
    return vehicule;
  }

  @Get()
  findAll() {
    return this.vehiculeService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vehiculeService.findOne(id);
  }

  @Patch(':id')
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      skipMissingProperties: true,
    }),
  )
  async update(
    @Param('id') id: string,
    @Body() updateVehiculeDto: UpdateVehiculeDto,
  ) {
    const updatedVehicule = await this.vehiculeService.update(
      id,
      updateVehiculeDto,
    );
    console.log('✏️ Vehicle updated successfully:', updatedVehicule);
    return updatedVehicule;
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const removedVehicule = await this.vehiculeService.remove(id);
    console.log('🗑️ Vehicle removed successfully:', removedVehicule);
    return removedVehicule;
  }
}
