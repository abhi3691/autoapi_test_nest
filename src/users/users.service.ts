import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async create(createUserDto: CreateUserDto) {
    const { name, email, age } = createUserDto;

    // ✅ Validate required fields
    if (!name) throw new BadRequestException('Name is required');
    if (!email) throw new BadRequestException('Email is required');
    if (age === undefined || age === null) {
      throw new BadRequestException('Age is required');
    }

    // ✅ Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestException('Invalid email format');
    }

    // ✅ Validate age (must be a number and not negative)
    if (typeof age !== 'number' || isNaN(age)) {
      throw new BadRequestException('Age must be a valid number');
    }
    if (age < 0) {
      throw new BadRequestException('Age cannot be negative');
    }

    // ✅ Check if email already exists
    const existingUser = await this.userRepo.findOneBy({ email });
    if (existingUser) {
      throw new BadRequestException(`User with email ${email} already exists`);
    }

    const user = this.userRepo.create(createUserDto);
    return this.userRepo.save(user);
  }

  findAll() {
    return this.userRepo.find();
  }

  async findOne(id: number) {
    const user = await this.userRepo.findOneBy({ id });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    if (updateUserDto.email) {
      const existingUser = await this.userRepo.findOneBy({
        email: updateUserDto.email,
      });
      if (existingUser && existingUser.id !== id) {
        throw new BadRequestException(
          `Email ${updateUserDto.email} is already in use`,
        );
      }
    }

    if (updateUserDto.age !== undefined) {
      if (typeof updateUserDto.age !== 'number' || isNaN(updateUserDto.age)) {
        throw new BadRequestException('Age must be a valid number');
      }
      if (updateUserDto.age < 0) {
        throw new BadRequestException('Age cannot be negative');
      }
    }

    await this.userRepo.update(id, updateUserDto);
    return this.findOne(id);
  }

  async remove(id: number) {
    const user = await this.findOne(id);
    return this.userRepo.remove(user);
  }
}
